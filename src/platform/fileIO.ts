import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { Doc } from '@/model/doc';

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

/**
 * Parses an `.atelier` ZIP file or raw JSON file into a Doc object.
 */
export async function parseAtelierFile(file: File): Promise<Doc> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  try {
    // Attempt ZIP extraction
    const unzipped = unzipSync(bytes);
    const docFile = unzipped['document.json'];
    if (!docFile) {
      throw new Error('Invalid .atelier file: missing document.json');
    }
    const jsonString = strFromU8(docFile);
    const doc = JSON.parse(jsonString) as Doc;
    if (!doc.id || !doc.pages) {
      throw new Error('Invalid document schema');
    }
    return doc;
  } catch {
    // Fallback: raw JSON parse if file was saved uncompressed
    const text = strFromU8(bytes);
    const doc = JSON.parse(text) as Doc;
    if (!doc.id || !doc.pages) {
      throw new Error('Invalid document schema');
    }
    return doc;
  }
}
