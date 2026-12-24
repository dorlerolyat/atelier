import type { FontFace } from '@/model/fonts';

/** URLs of every bundled font file, keyed by file name. */
const FILES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../generated/fonts/*.woff', { eager: true, query: '?url', import: 'default' }),
  ).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]),
);

const cache = new Map<string, Promise<Uint8Array | null>>();

/** The WOFF bytes of one face, or null if that subset doesn't exist. */
export function fetchFontFile(face: FontFace, subset: 'latin' | 'latin-ext'): Promise<Uint8Array | null> {
  const name = `${face.font.id}-${subset}-${face.weight}-${face.style}.woff`;
  let hit = cache.get(name);
  if (!hit) {
    const url = FILES[name];
    hit = url
      ? fetch(url).then(async (r) => {
          if (!r.ok) throw new Error(`Font file ${name} is missing (${r.status})`);
          return new Uint8Array(await r.arrayBuffer());
        })
      : Promise.resolve(null);
    hit.catch(() => cache.delete(name));
    cache.set(name, hit);
  }
  return hit;
}
