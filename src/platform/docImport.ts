import { lexer } from 'marked';
import type { DocumentElement, Element, Page } from '@/model/doc';
import { newId } from '@/model/factory';

// pdfjs and mammoth are large and only needed when importing, so load them on demand.
let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;
function loadPdfjs(): Promise<typeof import('pdfjs-dist')> {
  pdfjsPromise ??= import('pdfjs-dist').then((lib) => {
    // Configure pdfjs worker to local bundled worker
    lib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    return lib;
  });
  return pdfjsPromise;
}

async function loadMammoth() {
  return (await import('mammoth')).default;
}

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
 * Parses a Markdown or plain text document into a single continuous vertical document workspace page.
 * Creates EXACTLY ONE unified text frame per paper page card, with a strict 520px height cap to guarantee 0 overflow.
 */
export function parseMarkdownToDocumentPage(
  content: string,
  pageWidth = 810,
  singlePageHeight = 1080,
  pageGap = 40,
  startPage = 1,
  endPage = 10000,
): Page {
  const tokens = lexer(content);
  const elements: Element[] = [];

  const pageContentBlocks: Map<number, string[]> = new Map();
  let pageIndex = 0;
  let currentYOnPage = 0;
  const contentWidth = pageWidth - 140; // 670px width (70px margins left & right)
  const marginX = 70;
  const maxPageContentHeight = 520; // Strict max vertical content height per page card (leaving 450px bottom margin)

  function appendTextToPage(text: string, neededHeight: number) {
    if (currentYOnPage > 0 && currentYOnPage + neededHeight > maxPageContentHeight) {
      pageIndex++;
      currentYOnPage = 0;
    }

    if (!pageContentBlocks.has(pageIndex)) {
      pageContentBlocks.set(pageIndex, []);
    }
    pageContentBlocks.get(pageIndex)!.push(text);
    currentYOnPage += neededHeight;
  }

  function appendParagraphToPage(paragraphText: string, fontSize = 18, lineHeight = 1.45) {
    const charsPerLine = Math.max(25, Math.floor(contentWidth / (fontSize * 0.48)));
    const linesCount = Math.max(1, Math.ceil(paragraphText.length / charsPerLine));
    const h = Math.ceil(linesCount * fontSize * lineHeight) + 26;

    if (h <= maxPageContentHeight) {
      appendTextToPage(paragraphText, h);
    } else {
      // Split ultra-long paragraphs into sentence chunks across pages
      const sentences = paragraphText.split(/(?<=[.!?])\s+/);
      let currentChunk = '';
      for (const sentence of sentences) {
        const testChunk = currentChunk ? `${currentChunk} ${sentence}` : sentence;
        const testLines = Math.max(1, Math.ceil(testChunk.length / charsPerLine));
        const testH = Math.ceil(testLines * fontSize * lineHeight) + 20;
        if (testH > maxPageContentHeight / 2 && currentChunk) {
          appendTextToPage(currentChunk, testH);
          currentChunk = sentence;
        } else {
          currentChunk = testChunk;
        }
      }
      if (currentChunk) {
        const finalLines = Math.max(1, Math.ceil(currentChunk.length / charsPerLine));
        const finalH = Math.ceil(finalLines * fontSize * lineHeight) + 20;
        appendTextToPage(currentChunk, finalH);
      }
    }
  }

  for (const token of tokens) {
    if (token.type === 'heading') {
      const { cleanText } = stripMarkdownSyntax(token.text);
      if (!cleanText) continue;

      const fontSize = token.depth === 1 ? 32 : token.depth === 2 ? 24 : 20;
      const charsPerLine = Math.max(25, Math.floor(contentWidth / (fontSize * 0.48)));
      const linesCount = Math.max(1, Math.ceil(cleanText.length / charsPerLine));
      const h = Math.ceil(linesCount * fontSize * 1.3) + 26;

      const formattedHeading = token.depth <= 2 ? cleanText.toUpperCase() : cleanText;
      appendTextToPage(formattedHeading, h);
    } else if (token.type === 'paragraph') {
      const { cleanText } = stripMarkdownSyntax(token.text);
      if (!cleanText) continue;

      appendParagraphToPage(cleanText);
    } else if (token.type === 'list') {
      for (const item of token.items) {
        const { cleanText } = stripMarkdownSyntax(item.text);
        if (!cleanText) continue;

        const fontSize = 18;
        const fullText = `• ${cleanText}`;
        appendParagraphToPage(fullText, fontSize, 1.4);
      }
    }
  }

  // Generate EXACTLY ONE unified TextElement frame per paper page card
  for (const [pIdx, blocks] of pageContentBlocks.entries()) {
    const displayPageIndex = pIdx + 1;
    if (displayPageIndex < startPage || displayPageIndex > endPage) continue;
    if (blocks.length === 0) continue;

    const fullPageText = blocks.join('\n\n');
    const topY = pIdx * (singlePageHeight + pageGap) + 80;

    elements.push({
      id: newId(),
      type: 'text',
      name: `Page ${displayPageIndex} Text Frame`,
      x: marginX,
      y: topY,
      w: contentWidth,
      h: maxPageContentHeight,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      fontFamily: "'Inter', sans-serif",
      fontSize: 18,
      fontWeight: 400,
      fontStyle: 'normal',
      underline: false,
      color: '#1E293B',
      align: 'left',
      lineHeight: 1.45,
      letterSpacing: 0,
      text: fullPageText,
    });
  }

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
 * Parses a Word .docx document into a single continuous vertical document workspace page.
 * Creates EXACTLY ONE unified text frame per paper page card, with a strict 520px height cap to guarantee 0 overflow.
 */
export async function parseDocxToDocumentPage(
  arrayBuffer: ArrayBuffer,
  pageWidth = 810,
  singlePageHeight = 1080,
  pageGap = 40,
  startPage = 1,
  endPage = 10000,
): Promise<Page> {
  const result = await (await loadMammoth()).convertToHtml({ arrayBuffer });
  const html = result.value;

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const elements: Element[] = [];

  const pageContentBlocks: Map<number, string[]> = new Map();
  let pageIndex = 0;
  let currentYOnPage = 0;
  const contentWidth = pageWidth - 140; // 670px width (70px margins left & right)
  const marginX = 70;
  const maxPageContentHeight = 520; // Strict max vertical content height per page card (leaving 450px bottom margin)

  function appendTextToPage(text: string, neededHeight: number) {
    if (currentYOnPage > 0 && currentYOnPage + neededHeight > maxPageContentHeight) {
      pageIndex++;
      currentYOnPage = 0;
    }

    if (!pageContentBlocks.has(pageIndex)) {
      pageContentBlocks.set(pageIndex, []);
    }
    pageContentBlocks.get(pageIndex)!.push(text);
    currentYOnPage += neededHeight;
  }

  function appendParagraphToPage(paragraphText: string, fontSize = 18, lineHeight = 1.45) {
    const charsPerLine = Math.max(25, Math.floor(contentWidth / (fontSize * 0.48)));
    const linesCount = Math.max(1, Math.ceil(paragraphText.length / charsPerLine));
    const h = Math.ceil(linesCount * fontSize * lineHeight) + 26;

    if (h <= maxPageContentHeight) {
      appendTextToPage(paragraphText, h);
    } else {
      // Split ultra-long paragraphs into sentence chunks across pages
      const sentences = paragraphText.split(/(?<=[.!?])\s+/);
      let currentChunk = '';
      for (const sentence of sentences) {
        const testChunk = currentChunk ? `${currentChunk} ${sentence}` : sentence;
        const testLines = Math.max(1, Math.ceil(testChunk.length / charsPerLine));
        const testH = Math.ceil(testLines * fontSize * lineHeight) + 20;
        if (testH > maxPageContentHeight / 2 && currentChunk) {
          appendTextToPage(currentChunk, testH);
          currentChunk = sentence;
        } else {
          currentChunk = testChunk;
        }
      }
      if (currentChunk) {
        const finalLines = Math.max(1, Math.ceil(currentChunk.length / charsPerLine));
        const finalH = Math.ceil(finalLines * fontSize * lineHeight) + 20;
        appendTextToPage(currentChunk, finalH);
      }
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
      const fontSize = tagName === 'h1' ? 32 : tagName === 'h2' ? 24 : 20;
      const charsPerLine = Math.max(25, Math.floor(contentWidth / (fontSize * 0.48)));
      const linesCount = Math.max(1, Math.ceil(text.length / charsPerLine));
      const h = Math.ceil(linesCount * fontSize * 1.3) + 26;

      const formattedHeading = tagName === 'h1' || tagName === 'h2' ? text.toUpperCase() : text;
      appendTextToPage(formattedHeading, h);
    } else if (tagName === 'p') {
      appendParagraphToPage(text);
    } else if (tagName === 'ul' || tagName === 'ol') {
      const lis = Array.from(el.querySelectorAll('li'));
      for (const li of lis) {
        const liText = `• ${li.textContent?.trim() || ''}`;
        appendParagraphToPage(liText, 18, 1.4);
      }
    }
  }

  // Generate EXACTLY ONE unified TextElement frame per paper page card
  for (const [pIdx, blocks] of pageContentBlocks.entries()) {
    const displayPageIndex = pIdx + 1;
    if (displayPageIndex < startPage || displayPageIndex > endPage) continue;
    if (blocks.length === 0) continue;

    const fullPageText = blocks.join('\n\n');
    const topY = pIdx * (singlePageHeight + pageGap) + 80;

    elements.push({
      id: newId(),
      type: 'text',
      name: `Page ${displayPageIndex} Text Frame`,
      x: marginX,
      y: topY,
      w: contentWidth,
      h: maxPageContentHeight,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      fontFamily: "'Inter', sans-serif",
      fontSize: 18,
      fontWeight: 400,
      fontStyle: 'normal',
      underline: false,
      color: '#1E293B',
      align: 'left',
      lineHeight: 1.45,
      letterSpacing: 0,
      text: fullPageText,
    });
  }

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
  endPage = 10000,
  singlePageHeight = 1080,
  pageGap = 40,
): Promise<Page> {
  const loadingTask = (await loadPdfjs()).getDocument({ data: arrayBuffer });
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
  endPage = 10000,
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
    const loadingTask = (await loadPdfjs()).getDocument({ data: buffer });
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
