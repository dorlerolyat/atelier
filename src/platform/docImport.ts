import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import { lexer } from 'marked';
import type { DocumentElement, Element, Page } from '@/model/doc';
import { newId } from '@/model/factory';

// Configure pdfjs worker to local bundled worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

export interface ImportedDocumentResult {
  pages: Page[];
  totalDocPages?: number;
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
 * Renders PDF pages into Atelier pages (with optional startPage / endPage range).
 */
export async function parsePdfToPages(
  arrayBuffer: ArrayBuffer,
  startPage = 1,
  endPage = 50,
): Promise<ImportedDocumentResult> {
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;
  const totalDocPages = pdfDoc.numPages;

  const actualStart = Math.max(1, startPage);
  const actualEnd = Math.min(totalDocPages, endPage);

  const pages: Page[] = [];
  let docWidth = 810;
  let docHeight = 1080;

  for (let pageNum = actualStart; pageNum <= actualEnd; pageNum++) {
    const pdfPage = await pdfDoc.getPage(pageNum);
    const viewport = pdfPage.getViewport({ scale: 1.5 });

    if (pageNum === actualStart) {
      docWidth = Math.round(viewport.width / 1.5);
      docHeight = Math.round(viewport.height / 1.5);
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
    totalDocPages,
    width: docWidth,
    height: docHeight,
  };
}

/**
 * Renders an entire document (.pdf, .docx, .md, .txt) into a single DocumentElement container.
 */
export async function parseDocumentToContainer(
  file: File,
  canvasWidth = 810,
  canvasHeight = 1080,
): Promise<DocumentElement> {
  const name = file.name.toLowerCase();
  const pageDataUrls: string[] = [];

  let fileType: 'pdf' | 'docx' | 'md' | 'txt';
  let boxWidth = Math.round(canvasWidth * 0.75);
  let boxHeight = Math.round(canvasHeight * 0.75);

  if (name.endsWith('.pdf')) {
    fileType = 'pdf';
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: buffer });
    const pdfDoc = await loadingTask.promise;

    for (let i = 1; i <= pdfDoc.numPages; i++) {
      const pdfPage = await pdfDoc.getPage(i);
      const viewport = pdfPage.getViewport({ scale: 1.5 });

      if (i === 1) {
        const aspect = viewport.height / viewport.width;
        boxWidth = Math.round(canvasWidth * 0.7);
        boxHeight = Math.round(boxWidth * aspect);
      }

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        await pdfPage.render({ canvasContext: ctx, viewport, canvas }).promise;
        pageDataUrls.push(canvas.toDataURL('image/png'));
      }
    }
  } else if (name.endsWith('.docx')) {
    fileType = 'docx';
    const buffer = await file.arrayBuffer();
    const pages = await parseDocxToPages(buffer, canvasWidth, canvasHeight);
    for (const p of pages) {
      pageDataUrls.push(renderPageToDataUrl(p));
    }
  } else {
    fileType = name.endsWith('.md') ? 'md' : 'txt';
    const text = await file.text();
    const pages = parseMarkdownToPages(text, canvasWidth, canvasHeight);
    for (const p of pages) {
      pageDataUrls.push(renderPageToDataUrl(p));
    }
  }

  return {
    id: newId(),
    type: 'document',
    name: file.name,
    fileName: file.name,
    fileType,
    x: Math.round((canvasWidth - boxWidth) / 2),
    y: Math.round((canvasHeight - boxHeight) / 2),
    w: boxWidth,
    h: boxHeight,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    pages: pageDataUrls,
    currentPageIndex: 0,
  };
}

/**
 * Renders an Atelier Page into a standalone PNG Data URL.
 */
function renderPageToDataUrl(page: Page, width = 810, height = 1080): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = page.background || '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    for (const el of page.elements) {
      if (el.type === 'text') {
        ctx.fillStyle = el.color || '#000000';
        ctx.font = `${el.fontWeight} ${el.fontSize}px ${el.fontFamily}`;
        ctx.fillText(el.text, el.x, el.y + el.fontSize);
      }
    }
  }

  return canvas.toDataURL('image/png');
}
