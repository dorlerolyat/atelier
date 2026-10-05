#!/usr/bin/env node
/**
 * Offline guarantee: fails if the production build references any external origin.
 *
 * Scans every shipped text file in dist/ (excluding source maps) for absolute
 * http(s) URLs. A small allowlist covers strings that are never fetched,
 * e.g. XML namespaces and error-message doc links baked into libraries.
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, extname, relative } from 'node:path';

const DIST = 'dist';
const TEXT_EXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg', '.txt']);

/** Hosts that appear as inert strings (namespaces, docs links in error messages). Never fetched. */
const ALLOWED_HOSTS = new Set([
  'www.w3.org', // SVG/XHTML/XLink namespaces
  'react.dev', // React production error decoder links
  'reactjs.org',
  'developer.mozilla.org', // error messages in some libs
  'github.com', // license/repo links in bundled node_modules
  'cdnjs.cloudflare.com', // inert fallback string in jsPDF
  'jspdf.default.namespaceuri', // inert XML namespace in jsPDF
]);

/** Exact URLs that are inert strings. Prefer this over allowing whole hosts. */
const ALLOWED_URLS = new Set([
  'https://tailwindcss.com', // license banner comment in generated CSS
  'https://bit.ly/wb-precache', // Workbox precache error-message doc link
  'https://bit.ly/3cXEKWf', // Fabric.js error link
  'https://tinyurl.com/y2uuvskb', // Dexie error doc link
  'http://bit.ly/2kdckMn', // Dexie error doc link
]);

if (!existsSync(DIST)) {
  console.error(`check-offline: ${DIST}/ not found. Run the build first.`);
  process.exit(1);
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

const URL_RE = /\bhttps?:\/\/[^\s"'`)<>\\]+/g;
const violations = [];

for (const file of walk(DIST)) {
  if (file.endsWith('.map') || !TEXT_EXT.has(extname(file))) continue;
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(URL_RE)) {
    if (ALLOWED_URLS.has(match[0])) continue;
    let host;
    try {
      host = new URL(match[0]).hostname;
    } catch {
      continue; // fragment like "http://" built at runtime
    }
    if (!host || ALLOWED_HOSTS.has(host)) continue;
    const line = text.slice(0, match.index).split('\n').length;
    violations.push(`${relative('.', file)}:${line}  ${match[0]}`);
  }
}

if (violations.length) {
  console.error(`\n✗ check-offline: ${violations.length} external URL reference(s) found in build:\n`);
  for (const v of violations) console.error('  ' + v);
  console.error(
    '\nAtelier must not reference external origins. Bundle the asset locally or extend the allowlist (with justification).\n',
  );
  process.exit(1);
}

console.log('✓ check-offline: no external URL references in dist/');
