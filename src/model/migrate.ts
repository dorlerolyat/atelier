import { DOC_VERSION, pageSize, type Doc, type Page, type PageFlow } from './doc';

const V1_SHEET_GAP = 40;
const V1_IMPORT_NAME = /^(Page \d+ Text Frame|PDF Page \d+)$/;

/**
 * v1 treated every page taller than 1150px as an imported document, which cut
 * Stories and posters into slices. v2 marks imported documents explicitly.
 * A v1 page only becomes a flow if it holds imported content and its height is
 * exactly a whole number of sheets.
 *
 * v3 only adds optional fields and element kinds, so v2 designs need no changes.
 */
function inferV1Flow(doc: Doc, page: Page): PageFlow | undefined {
  if (!page.elements.some((e) => V1_IMPORT_NAME.test(e.name))) return undefined;
  const { height } = pageSize(doc, page);
  const pdfSheet = page.elements.find((e) => /^PDF Page \d+$/.test(e.name))?.h;
  for (const sheet of [pdfSheet, doc.height, 1080]) {
    if (!sheet || sheet >= height) continue;
    if ((height + V1_SHEET_GAP) % (sheet + V1_SHEET_GAP) === 0) return { sheetHeight: sheet, gap: V1_SHEET_GAP };
  }
  return undefined;
}

/** Bring a document from any older version up to date. Never mutates its input. */
export function migrateDoc(input: Doc): Doc {
  const version = input.version ?? 1;
  if (version > DOC_VERSION) {
    throw new Error('This design was made with a newer version of Atelier. Update Atelier to open it.');
  }
  if (version === DOC_VERSION) return input;
  return {
    ...input,
    version: DOC_VERSION,
    pages: input.pages.map((page) => {
      const flow = page.flow ?? (version < 2 ? inferV1Flow(input, page) : undefined);
      return flow ? { ...page, flow } : page;
    }),
  };
}

/** Check untrusted JSON is shaped like a design before anything touches it. */
export function parseDoc(value: unknown): Doc {
  const doc = value as Partial<Doc> | null;
  const ok =
    !!doc &&
    typeof doc === 'object' &&
    typeof doc.id === 'string' &&
    Number.isFinite(doc.width) &&
    Number.isFinite(doc.height) &&
    Array.isArray(doc.pages) &&
    doc.pages.length > 0 &&
    doc.pages.every((p) => p && typeof p.id === 'string' && Array.isArray(p.elements));
  if (!ok) throw new Error("This file isn't a valid Atelier design.");
  return migrateDoc(doc as Doc);
}
