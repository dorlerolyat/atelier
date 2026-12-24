import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { Doc } from '@/model/doc';
import { parseDoc } from '@/model/migrate';
import { addAsset, assetRef, docSrcs, externalizeImages, getAsset, mapDocSrcs } from './assets';

interface AssetEntry {
  id: string;
  name: string;
  type: string;
}

/** Packs a design and the pictures it uses into one portable `.atelier` ZIP file. */
export async function exportAtelierFile(doc: Doc): Promise<Blob> {
  const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {};
  const index: AssetEntry[] = [];
  for (const src of docSrcs(doc)) {
    const asset = await getAsset(src);
    if (!asset) continue;
    index.push({ id: asset.id, name: asset.name, type: asset.blob.type });
    // Pictures are already compressed.
    files[`assets/${asset.id}`] = [new Uint8Array(await asset.blob.arrayBuffer()), { level: 0 }];
  }
  files['document.json'] = strToU8(JSON.stringify(doc));
  files['assets.json'] = strToU8(JSON.stringify(index));
  return new Blob([zipSync(files) as BlobPart], { type: 'application/x-atelier' });
}

/**
 * Prompts browser download of an `.atelier` project file.
 */
export async function downloadAtelierFile(doc: Doc): Promise<void> {
  const blob = await exportAtelierFile(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'design'}.atelier`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const INVALID = "This file isn't a valid Atelier design.";

function readJson(bytes: Uint8Array | undefined): unknown {
  try {
    return JSON.parse(strFromU8(bytes!));
  } catch {
    throw new Error(INVALID);
  }
}

/** Reads an `.atelier` archive, or the bare JSON of one, and stores the pictures inside it. */
export async function parseAtelierFile(file: File): Promise<Doc> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // "PK"
  if (!isZip) return externalizeImages(parseDoc(readJson(bytes)));

  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes);
  } catch {
    throw new Error(INVALID);
  }
  const doc = parseDoc(readJson(entries['document.json']));
  const index = entries['assets.json'] ? (readJson(entries['assets.json']) as AssetEntry[]) : [];
  // Ids are recomputed from the contents, so a file can't replace a picture you already have.
  const renamed = new Map<string, string>();
  for (const { id, name, type } of index) {
    const data = entries[`assets/${id}`];
    if (!data) continue;
    const asset = await addAsset(new Blob([data as BlobPart], { type: String(type) }), String(name), false);
    renamed.set(assetRef(id), assetRef(asset.id));
  }
  return externalizeImages(mapDocSrcs(doc, (src) => renamed.get(src) ?? src));
}
