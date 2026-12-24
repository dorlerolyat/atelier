import type { Doc, Element } from '@/model/doc';
import { loadBrand } from './brand';
import { db } from './db';

/**
 * Pictures are stored once, named by the hash of their contents, and elements
 * point at them with `asset:<hash>`. Designs stay small and duplicates are free.
 */
export interface Asset {
  id: string;
  blob: Blob;
  name: string;
  width: number;
  height: number;
  createdAt: number;
  /** 1 = listed in the Uploads panel, 0 = only used by designs. (IndexedDB can't index booleans.) */
  inLibrary: 0 | 1;
}

/** How a picture is saved. Safari can't store Blobs in private windows, so it is kept as plain bytes. */
export type StoredAsset = Omit<Asset, 'blob'> & {
  bytes?: ArrayBuffer;
  type?: string;
  /** Only in pictures saved by early versions. */
  blob?: Blob;
};

function fromStored({ bytes, type, blob, ...rest }: StoredAsset): Asset {
  return { ...rest, blob: blob ?? new Blob([bytes ?? new ArrayBuffer(0)], { type }) };
}

const PREFIX = 'asset:';
const DAY_MS = 24 * 60 * 60 * 1000;

export const isAssetRef = (src: string) => src.startsWith(PREFIX);
export const assetRef = (id: string) => PREFIX + id;
const assetId = (ref: string) => ref.slice(PREFIX.length);

async function hashBytes(bytes: ArrayBuffer): Promise<string> {
  // crypto.subtle needs HTTPS or localhost; plain-HTTP self-hosting falls back to a random name.
  if (!globalThis.crypto?.subtle) return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest.subarray(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function measure(blob: Blob): Promise<{ width: number; height: number }> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // SVGs without a size report 0.
    return { width: img.naturalWidth || 400, height: img.naturalHeight || 400 };
  } catch {
    throw new Error("This picture couldn't be opened. Try a PNG, JPG, WebP or SVG file.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Store a picture and return it. Storing the same picture twice keeps one copy. */
export async function addAsset(blob: Blob, name: string, inLibrary: boolean): Promise<Asset> {
  const bytes = await blob.arrayBuffer();
  const id = await hashBytes(bytes);
  const existing = await db.assets.get(id);
  if (existing) {
    if (inLibrary && !existing.inLibrary) {
      const listed = { name, inLibrary: 1 as const, createdAt: Date.now() };
      await db.assets.update(id, listed);
      return { ...fromStored(existing), ...listed };
    }
    return fromStored(existing);
  }
  const size = await measure(blob);
  const info = { id, name, ...size, createdAt: Date.now(), inLibrary: inLibrary ? (1 as const) : (0 as const) };
  await db.assets.put({ ...info, bytes, type: blob.type });
  return { ...info, blob };
}

export async function listLibrary(): Promise<Asset[]> {
  return (await db.assets.where('inLibrary').equals(1).reverse().sortBy('createdAt')).map(fromStored);
}

/** Take a picture out of the Uploads panel. Designs that use it keep it. */
export async function removeFromLibrary(id: string): Promise<void> {
  await db.assets.update(id, { inLibrary: 0 });
}

const urls = new Map<string, Promise<string>>();

/** A URL the browser can load for any element `src`. */
export function resolveSrc(src: string): Promise<string> {
  if (!isAssetRef(src)) return Promise.resolve(src);
  let hit = urls.get(src);
  if (!hit) {
    hit = db.assets.get(assetId(src)).then((asset) => {
      if (!asset) throw new Error('A picture in this design is missing.');
      return URL.createObjectURL(fromStored(asset).blob);
    });
    hit.catch(() => urls.delete(src));
    urls.set(src, hit);
  }
  return hit;
}

/** SVG markup with links to in-memory pictures replaced by the pictures themselves. */
export async function inlinePictures(svg: string): Promise<string> {
  const bySrc = new Map<string, string>();
  for (const [src, pending] of urls) bySrc.set(await pending.catch(() => ''), src);
  const data = new Map<string, string>();
  for (const url of new Set(svg.match(/blob:[^"')\s]+/g) ?? [])) {
    const asset = await getAsset(bySrc.get(url) ?? '');
    if (asset) data.set(url, await blobToDataUrl(asset.blob));
  }
  return svg.replace(/blob:[^"')\s]+/g, (url) => data.get(url) ?? url);
}

export async function getAsset(src: string): Promise<Asset | undefined> {
  const stored = isAssetRef(src) ? await db.assets.get(assetId(src)) : undefined;
  return stored && fromStored(stored);
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Could not read file'));
    reader.readAsDataURL(blob);
  });
}

/** Decoded without `fetch`, because the security policy blocks fetching data: URLs. */
export function dataUrlToBlob(url: string): Blob {
  const comma = url.indexOf(',');
  const head = url.slice(5, comma);
  const body = url.slice(comma + 1);
  const type = head.split(';')[0] || 'application/octet-stream';
  if (!/;base64$/i.test(head)) return new Blob([decodeURIComponent(body)], { type });
  return new Blob([Uint8Array.from(atob(body), (c) => c.charCodeAt(0))], { type });
}

/** Every picture an element points at. */
export function elementSrcs(el: Element): string[] {
  if (el.type === 'image') return [el.src, el.cutoutSrc ?? ''].filter(Boolean);
  if (el.type === 'document') return el.pages;
  return [];
}

export function docSrcs(doc: Doc): Set<string> {
  return new Set(doc.pages.flatMap((p) => p.elements.flatMap(elementSrcs)));
}

/** Copy of a design with every picture reference passed through `map`. */
export function mapDocSrcs(doc: Doc, map: (src: string) => string): Doc {
  const mapElement = (el: Element): Element => {
    if (el.type === 'image') {
      return { ...el, src: el.src && map(el.src), cutoutSrc: el.cutoutSrc ? map(el.cutoutSrc) : el.cutoutSrc };
    }
    return el.type === 'document' ? { ...el, pages: el.pages.map(map) } : el;
  };
  return { ...doc, pages: doc.pages.map((p) => ({ ...p, elements: p.elements.map(mapElement) })) };
}

/** Move pictures embedded in an old design into shared storage. The original is left untouched. */
export async function externalizeImages(doc: Doc): Promise<Doc> {
  const embedded = [...docSrcs(doc)].filter((s) => s.startsWith('data:'));
  if (!embedded.length) return doc;
  const moved = new Map<string, string>();
  for (const src of embedded) {
    try {
      moved.set(src, assetRef((await addAsset(dataUrlToBlob(src), 'Picture', false)).id));
    } catch (err) {
      console.warn('Keeping a picture embedded:', err); // Still works, just isn't shared.
    }
  }
  return mapDocSrcs(doc, (src) => moved.get(src) ?? src);
}

/**
 * Delete pictures nothing uses. Runs at startup only, and skips recent ones:
 * another tab may have added them without having saved its design yet.
 */
export async function collectUnusedAssets(): Promise<void> {
  const cutoff = Date.now() - DAY_MS;
  const candidates = await db.assets
    .where('inLibrary')
    .equals(0)
    .filter((a) => a.createdAt < cutoff)
    .primaryKeys();
  if (!candidates.length) return;
  const used = new Set<string>((await loadBrand()).logos);
  await db.docs.each((doc) => docSrcs(doc).forEach((src) => used.add(src)));
  await db.assets.bulkDelete(candidates.filter((id) => !used.has(assetRef(id))));
}
