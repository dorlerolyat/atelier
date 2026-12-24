import Dexie, { type EntityTable } from 'dexie';
import type { Doc } from '@/model/doc';
import { newId } from '@/model/factory';
import { migrateDoc } from '@/model/migrate';
import type { StoredAsset } from './assets';

interface Setting {
  key: string;
  value: unknown;
}

export class AtelierDatabase extends Dexie {
  docs!: EntityTable<Doc, 'id'>;
  assets!: EntityTable<StoredAsset, 'id'>;
  settings!: EntityTable<Setting, 'key'>;

  constructor() {
    super('AtelierDatabase');
    this.version(1).stores({
      docs: 'id, title, updatedAt, createdAt',
    });
    this.version(2).stores({
      docs: 'id, title, updatedAt, createdAt',
      assets: 'id, inLibrary, createdAt',
    });
    this.version(3).stores({
      docs: 'id, title, updatedAt, createdAt',
      assets: 'id, inLibrary, createdAt',
      settings: 'key',
    });
  }
}

export const db = new AtelierDatabase();

export async function saveDocToDB(doc: Doc): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const updatedDoc = { ...doc, updatedAt: Date.now() };
    await db.docs.put(updatedDoc);
  } catch (err) {
    console.warn('IndexedDB save warning:', err);
  }
}

export async function loadDocFromDB(id: string): Promise<Doc | undefined> {
  if (typeof indexedDB === 'undefined') return undefined;
  try {
    const doc = await db.docs.get(id);
    return doc && migrateDoc(doc);
  } catch {
    return undefined;
  }
}

export async function listDocsFromDB(): Promise<Doc[]> {
  if (typeof indexedDB === 'undefined') return [];
  try {
    return (await db.docs.orderBy('updatedAt').reverse().toArray()).flatMap((doc) => {
      try {
        return [migrateDoc(doc)];
      } catch (err) {
        console.warn(`Skipping design ${doc.id}:`, err);
        return [];
      }
    });
  } catch {
    return [];
  }
}

/** An imported file must never replace a saved design, so give it a fresh id if its own is taken. */
export async function withFreeId(doc: Doc): Promise<Doc> {
  if (typeof indexedDB === 'undefined') return doc;
  return (await db.docs.get(doc.id)) ? { ...doc, id: newId() } : doc;
}

export async function deleteDocFromDB(id: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    await db.docs.delete(id);
  } catch (err) {
    console.warn('IndexedDB delete error:', err);
  }
}

export async function duplicateDocInDB(id: string): Promise<Doc | undefined> {
  if (typeof indexedDB === 'undefined') return undefined;
  const original = await loadDocFromDB(id);
  if (!original) return undefined;

  const now = Date.now();
  const copy: Doc = {
    ...structuredClone(original),
    id: newId(),
    title: `${original.title} (Copy)`,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await db.docs.put(copy);
    return copy;
  } catch {
    return undefined;
  }
}
