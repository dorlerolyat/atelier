import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { Doc } from '@/model/doc';
import { parseDoc } from '@/model/migrate';

/**
 * Packs a document into a portable `.atelier` ZIP file.
 */
export function exportAtelierFile(doc: Doc): Blob {
  const jsonString = JSON.stringify(doc, null, 2);
  const jsonBytes = strToU8(jsonString);

  const zipData = zipSync({
    'document.json': jsonBytes,
  });

  return new Blob([zipData], { type: 'application/x-atelier' });
}

/**
 * Prompts browser download of an `.atelier` project file.
 */
export function downloadAtelierFile(doc: Doc): void {
  const blob = exportAtelierFile(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'design'}.atelier`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Reads an `.atelier` archive, or the bare JSON of one, and brings it up to date. */
export async function parseAtelierFile(file: File): Promise<Doc> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // "PK"
  const json = isZip ? unzipSync(bytes)['document.json'] : bytes;
  if (!json) throw new Error("This file isn't a valid Atelier design.");
  let value: unknown;
  try {
    value = JSON.parse(strFromU8(json));
  } catch {
    throw new Error("This file isn't a valid Atelier design.");
  }
  return parseDoc(value);
}
