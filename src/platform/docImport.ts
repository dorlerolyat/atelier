import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import { lexer } from 'marked';
import type { Element, Page } from '@/model/doc';
import { newId } from '@/model/factory';

// Configure pdfjs worker to local bundled worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

export interface ImportedDocumentResult {
  pages: Page[];
  width?: number;
  height?: number;
}

/**
 * Parses a Markdown or plain text document into structured Atelier canvas pages.
 */
export function parseMarkdownToPages(content: string, pageWidth = 810, pageHeight = 1080): Page[] {
  const tokens = lexer(content);
  const pages: Page[] = [];

  let currentElements: Element[] = [];
  let currentY = 100;
  const contentWidth = pageWidth - 160;

  function pushPage() {
    pages.push({
      id: newId(),
      background: '#FFFFFF',
      elements: currentElements,
    });
    currentElements = [];
    currentY = 100;
  }

  function checkY(neededHeight: number) {
    if (currentY + neededHeight > pageHeight - 100) {
      pushPage();
    }
  }

  for (const token of tokens) {
    if (token.type === 'heading') {
      const fontSize = token.depth === 1 ? 42 : token.depth === 2 ? 32 : 24;
      const h = Math.ceil(fontSize * 1.3);
      checkY(h + 20);

      currentElements.push({
        id: newId(),
        type: 'text',
        name: `Heading ${token.depth}`,
        x: 80,
        y: currentY,
        w: contentWidth,
        h,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        fontFamily: "'Inter', sans-serif",
        fontSize,
        fontWeight: token.depth === 1 ? 900 : 700,
        fontStyle: 'normal',
        underline: false,
        color: '#0F172A',
        align: 'left',
        lineHeight: 1.2,
        letterSpacing: 0,
        text: token.text,
      });

      currentY += h + 20;
    } else if (token.type === 'paragraph') {
      const fontSize = 18;
      // Estimate height based on character length
      const approxLines = Math.max(1, Math.ceil(token.text.length / 55));
      const h = approxLines * 28;
      checkY(h + 16);

      currentElements.push({
        id: newId(),
        type: 'text',
        name: 'Paragraph',
        x: 80,
        y: currentY,
        w: contentWidth,
        h,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        fontFamily: "'Inter', sans-serif",
        fontSize,
        fontWeight: 400,
        fontStyle: 'normal',
        underline: false,
        color: '#334155',
        align: 'left',
        lineHeight: 1.5,
        letterSpacing: 0,
        text: token.text,
      });

      currentY += h + 16;
    } else if (token.type === 'list') {
      for (const item of token.items) {
        const fontSize = 18;
        const text = `• ${item.text}`;
        const approxLines = Math.max(1, Math.ceil(text.length / 50));
        const h = approxLines * 26;
        checkY(h + 10);

        currentElements.push({
          id: newId(),
          type: 'text',
          name: 'List Item',
          x: 100,
          y: currentY,
          w: contentWidth - 20,
          h,
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          fontFamily: "'Inter', sans-serif",
          fontSize,
          fontWeight: 400,
          fontStyle: 'normal',
          underline: false,
          color: '#1E293B',
          align: 'left',
          lineHeight: 1.4,
          letterSpacing: 0,
          text,
        });

        currentY += h + 10;
      }
    }
  }

  if (currentElements.length > 0 || pages.length === 0) {
    pushPage();
  }

  return pages;
}

/**
 * Parses a Word .docx document into structured Atelier canvas pages.
 */
export async function parseDocxToPages(arrayBuffer: ArrayBuffer, pageWidth = 810, pageHeight = 1080): Promise<Page[]> {
  const result = await mammoth.convertToHtml({ arrayBuffer });
  const html = result.value;

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const pages: Page[] = [];

  let currentElements: Element[] = [];
  let currentY = 100;
  const contentWidth = pageWidth - 160;

  function pushPage() {
    pages.push({
      id: newId(),
      background: '#FFFFFF',
      elements: currentElements,
    });
    currentElements = [];
    currentY = 100;
  }

  function checkY(neededHeight: number) {
    if (currentY + neededHeight > pageHeight - 100) {
      pushPage();
    }
  }

  const nodes = Array.from(doc.body.childNodes);
  for (const node of nodes) {
    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const el = node as HTMLElement;
    const tagName = el.tagName.toLowerCase();
    const text = el.textContent?.trim() || '';
    if (!text) continue;

    if (tagName === 'h1' || tagName === 'h2' || tagName === 'h3') {
      const fontSize = tagName === 'h1' ? 38 : tagName === 'h2' ? 28 : 22;
      const h = Math.ceil(fontSize * 1.3);
      checkY(h + 20);

      currentElements.push({
        id: newId(),
        type: 'text',
        name: `Heading ${tagName.toUpperCase()}`,
        x: 80,
        y: currentY,
        w: contentWidth,
        h,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        fontFamily: "'Inter', sans-serif",
        fontSize,
        fontWeight: 700,
        fontStyle: 'normal',
        underline: false,
        color: '#0F172A',
        align: 'left',
        lineHeight: 1.2,
        letterSpacing: 0,
        text,
      });
      currentY += h + 20;
    } else if (tagName === 'p') {
      const fontSize = 18;
      const approxLines = Math.max(1, Math.ceil(text.length / 55));
      const h = approxLines * 28;
      checkY(h + 16);

      currentElements.push({
        id: newId(),
        type: 'text',
        name: 'Paragraph',
        x: 80,
        y: currentY,
        w: contentWidth,
        h,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        fontFamily: "'Inter', sans-serif",
        fontSize,
        fontWeight: 400,
        fontStyle: 'normal',
        underline: false,
        color: '#334155',
        align: 'left',
        lineHeight: 1.5,
        letterSpacing: 0,
        text,
      });
      currentY += h + 16;
    } else if (tagName === 'ul' || tagName === 'ol') {
      const lis = Array.from(el.querySelectorAll('li'));
      for (const li of lis) {
        const liText = `• ${li.textContent?.trim() || ''}`;
        const fontSize = 18;
        const approxLines = Math.max(1, Math.ceil(liText.length / 50));
        const h = approxLines * 26;
        checkY(h + 10);

        currentElements.push({
          id: newId(),
          type: 'text',
          name: 'List Item',
          x: 100,
          y: currentY,
          w: contentWidth - 20,
          h,
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          fontFamily: "'Inter', sans-serif",
          fontSize,
          fontWeight: 400,
          fontStyle: 'normal',
          underline: false,
          color: '#1E293B',
          align: 'left',
          lineHeight: 1.4,
          letterSpacing: 0,
          text: liText,
        });
        currentY += h + 10;
      }
    }
  }

  if (currentElements.length > 0 || pages.length === 0) {
    pushPage();
  }

  return pages;
}

/**
 * Renders each PDF page as a high-resolution canvas element onto Atelier pages.
 */
export async function parsePdfToPages(arrayBuffer: ArrayBuffer): Promise<ImportedDocumentResult> {
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  const pages: Page[] = [];
  let docWidth = 810;
  let docHeight = 1080;

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const pdfPage = await pdfDoc.getPage(pageNum);
    const viewport = pdfPage.getViewport({ scale: 2.0 });

    if (pageNum === 1) {
      docWidth = Math.round(viewport.width / 2);
      docHeight = Math.round(viewport.height / 2);
    }

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      await pdfPage.render({ canvasContext: ctx, viewport, canvas }).promise;
      const dataUrl = canvas.toDataURL('image/png');

      pages.push({
        id: newId(),
        background: '#FFFFFF',
        elements: [
          {
            id: newId(),
            type: 'image',
            name: `PDF Page ${pageNum}`,
            x: 0,
            y: 0,
            w: docWidth,
            h: docHeight,
            rotation: 0,
            opacity: 1,
            locked: false,
            hidden: false,
            src: dataUrl,
            flipX: false,
            flipY: false,
            cornerRadius: 0,
            filters: { brightness: 0, contrast: 0, saturation: 0, blur: 0 },
          },
        ],
      });
    }
  }

  return {
    pages,
    width: docWidth,
    height: docHeight,
  };
}
