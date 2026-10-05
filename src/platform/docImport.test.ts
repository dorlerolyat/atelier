import { describe, expect, it } from 'vitest';
import { parseMarkdownToPages } from './docImport';

describe('Document Importer', () => {
  it('parses Markdown into structured Atelier canvas pages with a single text frame per page', () => {
    const mdContent = `
# Chapter 1: The Beginning

This is a paragraph inside the document explaining the main story.

## Section 1.1: Details
• First bullet point
• Second bullet point
• Third bullet point
`;

    const pages = parseMarkdownToPages(mdContent, 810, 1080);
    expect(pages.length).toBeGreaterThan(0);

    const firstPage = pages[0];
    expect(firstPage).toBeDefined();
    expect(firstPage!.elements.length).toBeGreaterThanOrEqual(1);

    const textEl = firstPage!.elements[0];
    expect(textEl).toBeDefined();
    if (textEl && textEl.type === 'text') {
      expect(textEl.text).toContain('CHAPTER 1: THE BEGINNING');
      expect(textEl.text).toContain('This is a paragraph inside the document');
    }
  });
});
