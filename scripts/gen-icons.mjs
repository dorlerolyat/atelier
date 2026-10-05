#!/usr/bin/env node
/**
 * Generates PWA PNG icons from public/favicon.svg using rsvg-convert + ImageMagick.
 * Output is committed, so this only needs re-running when the icon changes.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const src = 'public/favicon.svg';
const out = 'public/icons';
mkdirSync(out, { recursive: true });

for (const size of [192, 512]) {
  execFileSync('rsvg-convert', ['-w', String(size), '-h', String(size), src, '-o', `${out}/icon-${size}.png`]);
}

// Maskable: icon at 80% on a solid background so OS masks don't crop it.
execFileSync('rsvg-convert', ['-w', '410', '-h', '410', src, '-o', `${out}/_tmp.png`]);
execFileSync('magick', [
  '-size',
  '512x512',
  'xc:#6d28d9',
  `${out}/_tmp.png`,
  '-gravity',
  'center',
  '-composite',
  `${out}/icon-maskable-512.png`,
]);
execFileSync('rm', [`${out}/_tmp.png`]);
console.log('Icons written to', out);
