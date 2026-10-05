import Dexie, { type EntityTable } from 'dexie';
import type { Doc } from '@/model/doc';

export class AtelierDatabase extends Dexie {
  docs!: EntityTable<Doc, 'id'>;

  constructor() {
    super('AtelierDatabase');
    this.version(1).stores({
      docs: 'id, title, updatedAt, createdAt',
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
    return await db.docs.get(id);
  } catch {
    return undefined;
  }
}

export async function listDocsFromDB(): Promise<Doc[]> {
  if (typeof indexedDB === 'undefined') return [];
  try {
    return await db.docs.orderBy('updatedAt').reverse().toArray();
  } catch {
    return [];
  }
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
    id: Math.random().toString(36).slice(2) + Date.now().toString(36),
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
