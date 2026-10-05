import { describe, expect, it } from 'vitest';
import { parseMarkdownToPages } from './docImport';

describe('Document Importer', () => {
  it('parses Markdown into structured Atelier canvas pages', () => {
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
    expect(firstPage!.elements.length).toBeGreaterThan(3);

    // Check heading element
    const headingEl = firstPage!.elements.find((e) => e.name.includes('Heading 1'));
    expect(headingEl).toBeDefined();
    if (headingEl && headingEl.type === 'text') {
      expect(headingEl.text).toBe('Chapter 1: The Beginning');
    }
  });
});
