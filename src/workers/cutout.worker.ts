/**
 * Finds the subject of a picture with BiRefNet_lite and cuts it out, all on this device.
 * The model and runtime are downloaded from our own site once, then kept for offline use.
 */
import * as ort from 'onnxruntime-web/wasm';
import runtimeUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { cutStrip, estimateEdgeColors } from '@/platform/matting';

export type CutoutRequest =
  /** Find the subject and cut it out. `models` is the full address of the folder with the model. */
  | { id: number; kind: 'cut'; picture: ImageBitmap; models: string }
  /** Cut along a mask drawn by hand. Only its transparency is used. */
  | { id: number; kind: 'apply'; picture: ImageBitmap; mask: ImageBitmap };

export type CutoutReply =
  | { id: number; type: 'progress'; phase: 'download' | 'prepare' | 'cut'; fraction: number }
  | { id: number; type: 'done'; blob: Blob }
  | { id: number; type: 'error'; message: string };

interface Manifest {
  bytes: number;
  parts: { file: string; bytes: number; sha256: string }[];
}

const SIZE = 1024;
const WASM_BYTES = 14_800_000; // Only used to show progress.
const CACHE = 'atelier-cutout-v1';

const reply = (message: CutoutReply) => self.postMessage(message);

function canvas2d(width: number, height: number): OffscreenCanvasRenderingContext2D {
  const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('This picture is too large for this device.');
  return ctx;
}

// ───────────────────────── downloading ─────────────────────────

async function readManifest(models: string): Promise<Manifest> {
  try {
    return (await (await fetch(`${models}cutout.json`)).json()) as Manifest;
  } catch {
    throw new Error("Background removal isn't available in this copy of Atelier.");
  }
}

async function hash(bytes: Uint8Array<ArrayBuffer>): Promise<string | null> {
  if (!crypto.subtle) return null; // Only on plain-HTTP hosts.
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Read a file from the cache, or download, check and cache it. */
async function getFile(
  url: string,
  onBytes: (count: number) => void,
  sha256?: string,
): Promise<Uint8Array<ArrayBuffer>> {
  const cache = 'caches' in self ? await caches.open(CACHE) : null;
  const saved = await cache?.match(url);
  if (saved) {
    const bytes = new Uint8Array(await saved.arrayBuffer());
    onBytes(bytes.length);
    return bytes;
  }

  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new Error('Background removal needs to download once. Connect to the internet and try again.');
  }
  if (!res.ok || !res.body) throw new Error(`The background remover couldn't be downloaded (error ${res.status}).`);
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let length = 0;
  for (const reader = res.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    length += value.length;
    onBytes(value.length);
  }
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  const got = sha256 && (await hash(bytes));
  if (got && got !== sha256) throw new Error('The background remover was damaged while downloading. Please try again.');
  const type = url.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
  // A full disk only means downloading again next time.
  await cache?.put(url, new Response(bytes, { headers: { 'Content-Type': type } })).catch(console.warn);
  return bytes;
}

async function forgetOldFiles(current: string[]): Promise<void> {
  if (!('caches' in self)) return;
  const cache = await caches.open(CACHE);
  const keep = new Set(current.map((url) => new URL(url, self.location.href).href));
  for (const request of await cache.keys()) if (!keep.has(request.url)) await cache.delete(request);
}

// ───────────────────────── model ─────────────────────────

type Progress = (phase: 'download' | 'prepare' | 'cut', fraction: number) => void;
let session: Promise<ort.InferenceSession> | null = null;

async function loadSession(models: string, onProgress: Progress): Promise<ort.InferenceSession> {
  const manifest = await readManifest(models);
  const total = manifest.bytes + WASM_BYTES;
  let received = 0;
  const onBytes = (count: number) => onProgress('download', Math.min(1, (received += count) / total));

  const wasm = await getFile(wasmUrl, onBytes);
  const model = new Uint8Array(manifest.bytes);
  let at = 0;
  for (const part of manifest.parts) {
    model.set(await getFile(models + part.file, onBytes, part.sha256), at);
    at += part.bytes;
  }
  void forgetOldFiles([wasmUrl, ...manifest.parts.map((p) => models + p.file)]).catch(console.warn);

  onProgress('prepare', 0);
  ort.env.wasm.wasmBinary = wasm.buffer;
  ort.env.wasm.wasmPaths = { mjs: new URL(runtimeUrl, self.location.href).href };
  // Threads need an isolated page (see sw.ts). Leave one core for the interface.
  ort.env.wasm.numThreads = self.crossOriginIsolated
    ? Math.min(8, Math.max(1, (navigator.hardwareConcurrency || 2) - 1))
    : 1;
  return ort.InferenceSession.create(model, {
    executionProviders: ['wasm'],
    // Expand the 8-bit weights while loading instead of on every run.
    extra: { session: { disable_quant_qdq: '1' } },
  });
}

/** Transparency of every pixel of a SIZE × SIZE version of the picture. */
async function findSubject(picture: ImageBitmap, models: string, onProgress: Progress): Promise<Uint8ClampedArray> {
  session ??= loadSession(models, onProgress);
  const model = await session.catch((err: unknown) => {
    session = null; // Allow another try.
    throw err;
  });
  onProgress('cut', 0);

  const ctx = canvas2d(SIZE, SIZE);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, 0, 0, SIZE, SIZE);
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);

  const count = SIZE * SIZE;
  const input = new Float32Array(count * 3);
  const mean = [0.485, 0.456, 0.406];
  const deviation = [0.229, 0.224, 0.225];
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < count; i++) input[c * count + i] = (data[i * 4 + c]! / 255 - mean[c]!) / deviation[c]!;
  }
  const output = await model.run({ [model.inputNames[0]!]: new ort.Tensor('float32', input, [1, 3, SIZE, SIZE]) });
  const scores = output[model.outputNames[0]!]!.data as Float32Array;
  return Uint8ClampedArray.from(scores, (score) => 255 / (1 + Math.exp(-score)));
}

// ───────────────────────── cutting ─────────────────────────

/** Cut a picture along the transparency of `mask`, at the picture's full size. */
async function cut(picture: ImageBitmap, mask: OffscreenCanvas | ImageBitmap): Promise<Blob> {
  const { width, height } = picture;
  const out = canvas2d(width, height);
  out.drawImage(picture, 0, 0);
  const wide = canvas2d(width, height);
  wide.imageSmoothingQuality = 'high';
  wide.drawImage(mask, 0, 0, width, height);

  // Edge colors change slowly, so a small version is enough to estimate them.
  const small = 512;
  const colors = canvas2d(small, small);
  colors.drawImage(picture, 0, 0, small, small);
  const alpha = canvas2d(small, small);
  alpha.drawImage(mask, 0, 0, small, small);
  const alphaPixels = alpha.getImageData(0, 0, small, small).data;
  const edge = estimateEdgeColors(
    colors.getImageData(0, 0, small, small).data,
    Uint8ClampedArray.from({ length: small * small }, (_, i) => alphaPixels[i * 4 + 3]!),
    small,
  );

  const stripRows = 512; // Keeps memory low for large photos.
  for (let top = 0; top < height; top += stripRows) {
    const rows = Math.min(stripRows, height - top);
    const pixels = out.getImageData(0, top, width, rows);
    cutStrip(pixels.data, wide.getImageData(0, top, width, rows).data, { top, width, rows, height }, edge);
    out.putImageData(pixels, 0, top);
  }
  // WebP keeps transparency at a fraction of the size. Browsers that can't write it give PNG.
  return out.canvas.convertToBlob({ type: 'image/webp', quality: 0.95 });
}

function maskCanvas(alpha: Uint8ClampedArray): OffscreenCanvas {
  const ctx = canvas2d(SIZE, SIZE);
  const pixels = ctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < alpha.length; i++) pixels.data[i * 4 + 3] = alpha[i]!;
  ctx.putImageData(pixels, 0, 0);
  return ctx.canvas;
}

function describe(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (/bad_alloc|out of memory|allocation|Aborted|OOM/i.test(message)) {
    return "This device doesn't have enough free memory to remove backgrounds. Try closing other tabs.";
  }
  return message || 'Background removal failed.';
}

self.onmessage = async ({ data }: MessageEvent<CutoutRequest>) => {
  const { id, picture } = data;
  try {
    let blob: Blob;
    if (data.kind === 'apply') {
      blob = await cut(picture, data.mask);
      data.mask.close();
    } else {
      const alpha = await findSubject(picture, data.models, (phase, fraction) =>
        reply({ id, type: 'progress', phase, fraction }),
      );
      const found = alpha.reduce((sum, a) => sum + (a > 127 ? 1 : 0), 0) / alpha.length;
      if (found < 0.002) throw new Error("Couldn't find a clear subject in this picture.");
      blob = await cut(picture, maskCanvas(alpha));
    }
    reply({ id, type: 'done', blob });
  } catch (err) {
    console.error(err);
    reply({ id, type: 'error', message: describe(err) });
  } finally {
    picture.close();
  }
};
