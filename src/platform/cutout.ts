import type { CutoutReply, CutoutRequest } from '@/workers/cutout.worker';
import { resolveSrc } from './assets';

export interface CutoutProgress {
  phase: 'download' | 'prepare' | 'cut';
  /** 0 to 1, only meaningful while downloading. */
  fraction: number;
}

interface Job {
  resolve: (blob: Blob) => void;
  reject: (err: Error) => void;
  onProgress?: (progress: CutoutProgress) => void;
}

type NewRequest<T = CutoutRequest> = T extends { id: number } ? Omit<T, 'id'> : never;

/** The model needs a few GB of memory, so let it go when it hasn't been used for a while. */
const IDLE_MS = 90_000;
const MAX_SIDE = 4096;

export class CutoutCancelled extends Error {}

let worker: Worker | null = null;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
let nextId = 1;
const jobs = new Map<number, Job>();

function stop(reason: Error): void {
  worker?.terminate();
  worker = null;
  for (const job of jobs.values()) job.reject(reason);
  jobs.clear();
}

export function cancelCutouts(): void {
  stop(new CutoutCancelled('Cancelled'));
}

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('../workers/cutout.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<CutoutReply>) => {
    const job = jobs.get(data.id);
    if (!job) return;
    if (data.type === 'progress') {
      job.onProgress?.(data);
      return;
    }
    jobs.delete(data.id);
    if (data.type === 'done') job.resolve(data.blob);
    else job.reject(new Error(data.message));
    if (!jobs.size) idleTimer = setTimeout(() => stop(new CutoutCancelled('Idle')), IDLE_MS);
  };
  worker.onerror = (e) => {
    e.preventDefault();
    stop(new Error('Background removal stopped working. Please try again.'));
  };
  return worker;
}

function send(request: NewRequest, transfer: Transferable[], onProgress?: Job['onProgress']): Promise<Blob> {
  clearTimeout(idleTimer);
  const id = nextId++;
  return new Promise((resolve, reject) => {
    jobs.set(id, { resolve, reject, onProgress });
    getWorker().postMessage({ ...request, id }, transfer);
  });
}

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = await resolveSrc(src);
  await img.decode();
  return img;
}

/** Decoded through an <img>, which handles SVG files and photo orientation. */
async function loadBitmap(src: string): Promise<ImageBitmap> {
  const img = await loadImage(src);
  const [w, h] = [img.naturalWidth || 400, img.naturalHeight || 400];
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  return createImageBitmap(img, {
    resizeWidth: Math.max(1, Math.round(w * scale)),
    resizeHeight: Math.max(1, Math.round(h * scale)),
    resizeQuality: 'high',
  });
}

/** The picture with everything but its subject made transparent. */
export async function cutOutSubject(src: string, onProgress: Job['onProgress']): Promise<Blob> {
  const picture = await loadBitmap(src);
  const models = new URL('models/', document.baseURI).href;
  return send({ kind: 'cut', picture, models }, [picture], onProgress);
}

/** The picture cut along a hand-edited mask. */
export async function cutAlongMask(src: string, mask: HTMLCanvasElement): Promise<Blob> {
  const [picture, bitmap] = await Promise.all([loadBitmap(src), createImageBitmap(mask)]);
  return send({ kind: 'apply', picture, mask: bitmap }, [picture, bitmap]);
}
