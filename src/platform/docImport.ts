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
 * Strips raw inline Markdown syntax formatting (*, **, _, __, [], `) for clean text rendering.
 */
function stripMarkdownSyntax(raw: string): { cleanText: string; isBold: boolean; isItalic: boolean } {
  let text = raw.trim();
  let isBold = false;
  let isItalic = false;

  if ((text.startsWith('**') && text.endsWith('**')) || (text.startsWith('__') && text.endsWith('__'))) {
    isBold = true;
    text = text.slice(2, -2).trim();
  }
  if ((text.startsWith('*') && text.endsWith('*')) || (text.startsWith('_') && text.endsWith('_'))) {
    isItalic = true;
    text = text.slice(1, -1).trim();
  }

  text = text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/_(.*?)_/g, '$1')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/`(.*?)`/g, '$1');

  return { cleanText: text, isBold, isItalic };
}

/**
 * Parses a Markdown or plain text document into a single continuous vertical document workspace page,
 * grouping paragraphs per page into cohesive page body text blocks.
 */
export function parseMarkdownToDocumentPage(
  content: string,
  pageWidth = 810,
  singlePageHeight = 1080,
  pageGap = 40,
  startPage = 1,
  endPage = 500,
): Page {
  const tokens = lexer(content);
  const elements: Element[] = [];

  let pageIndex = 0;
  let currentY = 80;
  const contentWidth = pageWidth - 140;
  const marginX = 70;

  let currentBodyY = 80;
  let currentBodyParts: string[] = [];

  function flushBody() {
    if (currentBodyParts.length === 0) return;
    const fullText = currentBodyParts.join('\n\n');
    currentBodyParts = [];

    const displayPageIndex = pageIndex + 1;
    if (displayPageIndex >= startPage && displayPageIndex <= endPage) {
      const lines = fullText.split('\n');
      const fontSize = 18;
      let totalLines = 0;
      for (const line of lines) {
        if (!line.trim()) {
          totalLines += 0.5;
          continue;
        }
        const charsPerLine = Math.max(35, Math.floor(contentWidth / (fontSize * 0.52)));
        totalLines += Math.max(1, Math.ceil(line.length / charsPerLine));
      }
      const h = Math.ceil(totalLines * fontSize * 1.45);

      elements.push({
        id: newId(),
        type: 'text',
        name: `Page ${displayPageIndex} Body`,
        x: marginX,
        y: currentBodyY,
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
        color: '#1E293B',
        align: 'left',
        lineHeight: 1.45,
        letterSpacing: 0,
        text: fullText,
      });
    }
  }

  function advancePage() {
    flushBody();
    pageIndex++;
    currentY = pageIndex * (singlePageHeight + pageGap) + 80;
    currentBodyY = currentY;
  }

  function checkY(neededHeight: number) {
    const pageBottom = pageIndex * (singlePageHeight + pageGap) + singlePageHeight - 80;
    if (currentY + neededHeight > pageBottom) {
      advancePage();
    }
  }

  for (const token of tokens) {
    if (token.type === 'heading') {
      const { cleanText } = stripMarkdownSyntax(token.text);
      if (!cleanText) continue;

      const fontSize = token.depth === 1 ? 38 : token.depth === 2 ? 28 : 22;
      const charsPerLine = Math.max(30, Math.floor(contentWidth / (fontSize * 0.55)));
      const linesCount = Math.max(1, Math.ceil(cleanText.length / charsPerLine));
      const h = Math.ceil(linesCount * fontSize * 1.3);

      checkY(h + 24);
      flushBody();

      const displayPageIndex = pageIndex + 1;
      if (displayPageIndex >= startPage && displayPageIndex <= endPage) {
        elements.push({
          id: newId(),
          type: 'text',
          name: `Heading ${token.depth}: ${cleanText.slice(0, 20)}`,
          x: marginX,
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
          text: cleanText,
        });
      }

      currentY += h + 24;
      currentBodyY = currentY;
    } else if (token.type === 'paragraph') {
      const { cleanText } = stripMarkdownSyntax(token.text);
      if (!cleanText) continue;

      const fontSize = 18;
      const charsPerLine = Math.max(35, Math.floor(contentWidth / (fontSize * 0.52)));
      const linesCount = Math.max(1, Math.ceil(cleanText.length / charsPerLine));
      const h = Math.ceil(linesCount * fontSize * 1.45);

      checkY(h + 18);

      if (currentBodyParts.length === 0) {
        currentBodyY = currentY;
      }
      currentBodyParts.push(cleanText);
      currentY += h + 18;
    } else if (token.type === 'list') {
      for (const item of token.items) {
        const { cleanText } = stripMarkdownSyntax(item.text);
        if (!cleanText) continue;

        const fontSize = 18;
        const fullText = `• ${cleanText}`;
        const charsPerLine = Math.max(35, Math.floor((contentWidth - 20) / (fontSize * 0.52)));
        const linesCount = Math.max(1, Math.ceil(fullText.length / charsPerLine));
        const h = Math.ceil(linesCount * fontSize * 1.4);

        checkY(h + 12);

        if (currentBodyParts.length === 0) {
          currentBodyY = currentY;
        }
        currentBodyParts.push(fullText);
        currentY += h + 12;
      }
    }
  }

  flushBody();

  const numDocPages = Math.max(1, pageIndex + 1);
  const totalHeight = Math.max(singlePageHeight, numDocPages * singlePageHeight + (numDocPages - 1) * pageGap);

  return {
    id: newId(),
    name: 'Document Workspace',
    background: '#FFFFFF',
    width: pageWidth,
    height: totalHeight,
    elements,
  };
}

export function parseMarkdownToPages(content: string, pageWidth = 810, pageHeight = 1080): Page[] {
  return [parseMarkdownToDocumentPage(content, pageWidth, pageHeight)];
}

/**
 * Parses a Word .docx document into a single continuous vertical document workspace page,
 * grouping paragraphs per page into cohesive page body text blocks.
 */
export async function parseDocxToDocumentPage(
  arrayBuffer: ArrayBuffer,
  pageWidth = 810,
  singlePageHeight = 1080,
  pageGap = 40,
  startPage = 1,
  endPage = 500,
): Promise<Page> {
  const result = await mammoth.convertToHtml({ arrayBuffer });
  const html = result.value;

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const elements: Element[] = [];

  let pageIndex = 0;
  let currentY = 80;
  const contentWidth = pageWidth - 140;
  const marginX = 70;

  let currentBodyY = 80;
  let currentBodyParts: string[] = [];

  function flushBody() {
    if (currentBodyParts.length === 0) return;
    const fullText = currentBodyParts.join('\n\n');
    currentBodyParts = [];

    const displayPageIndex = pageIndex + 1;
    if (displayPageIndex >= startPage && displayPageIndex <= endPage) {
      const lines = fullText.split('\n');
      const fontSize = 18;
      let totalLines = 0;
      for (const line of lines) {
        if (!line.trim()) {
          totalLines += 0.5;
          continue;
        }
        const charsPerLine = Math.max(35, Math.floor(contentWidth / (fontSize * 0.52)));
        totalLines += Math.max(1, Math.ceil(line.length / charsPerLine));
      }
      const h = Math.ceil(totalLines * fontSize * 1.45);

      elements.push({
        id: newId(),
        type: 'text',
        name: `Page ${displayPageIndex} Body`,
        x: marginX,
        y: currentBodyY,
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
        color: '#1E293B',
        align: 'left',
        lineHeight: 1.45,
        letterSpacing: 0,
        text: fullText,
      });
    }
  }

  function advancePage() {
    flushBody();
    pageIndex++;
    currentY = pageIndex * (singlePageHeight + pageGap) + 80;
    currentBodyY = currentY;
  }

  function checkY(neededHeight: number) {
    const pageBottom = pageIndex * (singlePageHeight + pageGap) + singlePageHeight - 80;
    if (currentY + neededHeight > pageBottom) {
      advancePage();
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
      const charsPerLine = Math.max(30, Math.floor(contentWidth / (fontSize * 0.55)));
      const linesCount = Math.max(1, Math.ceil(text.length / charsPerLine));
      const h = Math.ceil(linesCount * fontSize * 1.3);
      checkY(h + 20);
      flushBody();

      const displayPageIndex = pageIndex + 1;
      if (displayPageIndex >= startPage && displayPageIndex <= endPage) {
        elements.push({
          id: newId(),
          type: 'text',
          name: `Heading ${tagName.toUpperCase()}`,
          x: marginX,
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
      }
      currentY += h + 20;
      currentBodyY = currentY;
    } else if (tagName === 'p') {
      const fontSize = 18;
      const charsPerLine = Math.max(35, Math.floor(contentWidth / (fontSize * 0.52)));
      const linesCount = Math.max(1, Math.ceil(text.length / charsPerLine));
      const h = Math.ceil(linesCount * fontSize * 1.45);
      checkY(h + 16);

      if (currentBodyParts.length === 0) {
        currentBodyY = currentY;
      }
      currentBodyParts.push(text);
      currentY += h + 16;
    } else if (tagName === 'ul' || tagName === 'ol') {
      const lis = Array.from(el.querySelectorAll('li'));
      for (const li of lis) {
        const liText = `• ${li.textContent?.trim() || ''}`;
        const fontSize = 18;
        const charsPerLine = Math.max(35, Math.floor((contentWidth - 20) / (fontSize * 0.52)));
        const linesCount = Math.max(1, Math.ceil(liText.length / charsPerLine));
        const h = Math.ceil(linesCount * fontSize * 1.4);
        checkY(h + 10);

        if (currentBodyParts.length === 0) {
          currentBodyY = currentY;
        }
        currentBodyParts.push(liText);
        currentY += h + 10;
      }
    }
  }

  flushBody();

  const numDocPages = Math.max(1, pageIndex + 1);
  const totalHeight = Math.max(singlePageHeight, numDocPages * singlePageHeight + (numDocPages - 1) * pageGap);

  return {
    id: newId(),
    name: 'Document Workspace',
    background: '#FFFFFF',
    width: pageWidth,
    height: totalHeight,
    elements,
  };
}

export async function parseDocxToPages(arrayBuffer: ArrayBuffer, pageWidth = 810, pageHeight = 1080): Promise<Page[]> {
  const docPage = await parseDocxToDocumentPage(arrayBuffer, pageWidth, pageHeight);
  return [docPage];
}

/**
 * Renders PDF pages into a single continuous vertical document workspace page.
 */
export async function parsePdfToDocumentPage(
  arrayBuffer: ArrayBuffer,
  startPage = 1,
  endPage = 50,
  singlePageHeight = 1080,
  pageGap = 40,
): Promise<Page> {
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;
  const totalDocPages = pdfDoc.numPages;

  const actualStart = Math.max(1, startPage);
  const actualEnd = Math.min(totalDocPages, endPage);

  const elements: Element[] = [];
  let docWidth = 810;
  let docHeight = singlePageHeight;

  let pageIdx = 0;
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

      const topY = pageIdx * (docHeight + pageGap);
      elements.push({
        id: newId(),
        type: 'image',
        name: `PDF Page ${pageNum}`,
        x: 0,
        y: topY,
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
      });
      pageIdx++;
    }
  }

  const numDocPages = Math.max(1, pageIdx);
  const totalHeight = Math.max(docHeight, numDocPages * docHeight + (numDocPages - 1) * pageGap);

  return {
    id: newId(),
    name: 'Document Workspace',
    background: '#FFFFFF',
    width: docWidth,
    height: totalHeight,
    elements,
  };
}

export async function parsePdfToPages(
  arrayBuffer: ArrayBuffer,
  startPage = 1,
  endPage = 50,
): Promise<ImportedDocumentResult> {
  const docPage = await parsePdfToDocumentPage(arrayBuffer, startPage, endPage);
  return {
    pages: [docPage],
    totalDocPages: docPage.elements.length,
    width: docPage.width,
    height: docPage.height,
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
        ctx.font = `${el.fontWeight || 400} ${el.fontSize || 18}px ${el.fontFamily || "'Inter', sans-serif"}`;
        const lines = el.text.split('\n');
        let lineY = el.y + el.fontSize;
        for (const line of lines) {
          ctx.fillText(line, el.x, lineY);
          lineY += el.fontSize * (el.lineHeight || 1.3);
        }
      }
    }
  }

  return canvas.toDataURL('image/png');
}
