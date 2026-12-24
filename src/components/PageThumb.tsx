import { useEffect, useRef, useState } from 'react';
import { pageSheets, pageSize, type Page, type Size } from '@/model/doc';
import { renderPage } from '@/platform/render';

/** Longest side of a thumbnail in pixels. Sharp enough for the largest place they're shown. */
const MAX_SIDE = 520;

interface Job {
  picture: Promise<HTMLCanvasElement>;
  /** Thumbnails on screen waiting for this picture. */
  waiting: number;
}

/** Pages never change in place (each edit makes a new object), so the page itself is the cache key. */
const jobs = new WeakMap<Page, Job>();
let queue: Promise<unknown> = Promise.resolve();

function draw(doc: Size, page: Page): Job {
  const known = jobs.get(page);
  if (known) return known;
  const job: Job = { waiting: 0, picture: Promise.resolve().then(() => turn) };
  // One at a time with a breath in between, so a long list never freezes the app.
  const turn = queue.then(async () => {
    await new Promise((resolve) => setTimeout(resolve));
    if (!job.waiting) throw new Error('Not needed any more');
    const { width } = pageSize(doc, page);
    const sheet = pageSheets(doc, page)[0]!;
    const rendered = await renderPage(doc, page, { emptyFrames: true });
    try {
      const area = { left: 0, top: sheet.top, width, height: sheet.height };
      return rendered.canvas.toCanvasElement(MAX_SIDE / Math.max(width, sheet.height), area);
    } finally {
      void rendered.canvas.dispose();
    }
  });
  queue = turn.catch(() => jobs.delete(page));
  jobs.set(page, job);
  return job;
}

/** A real picture of a page, drawn once it scrolls into view. */
export function PageThumb({ doc, page, className = '' }: { doc: Size; page: Page; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const { width } = pageSize(doc, page);
  const height = pageSheets(doc, page)[0]!.height;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        setVisible(true);
        observer.disconnect();
      },
      { rootMargin: '200px' },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let live = true;
    const job = draw({ width: doc.width, height: doc.height }, page);
    job.waiting++;
    job.picture.then(
      (picture) => {
        const canvas = ref.current;
        if (!live || !canvas) return;
        canvas.width = picture.width;
        canvas.height = picture.height;
        canvas.getContext('2d')!.drawImage(picture, 0, 0);
        canvas.dataset.ready = 'true';
      },
      (err) => live && console.warn('Thumbnail skipped:', err),
    );
    return () => {
      live = false;
      job.waiting--;
    };
  }, [visible, page, doc.width, doc.height]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={className}
      style={{ aspectRatio: `${width} / ${height}`, background: page.background }}
    />
  );
}
