#!/usr/bin/env node
/**
 * Prepares the background-removal model in public/models/ (not in git).
 *
 * Downloads a pinned ONNX export of BiRefNet_lite (MIT, github.com/ZhengPeng7/BiRefNet),
 * checks its hash, stores its weights in 8 bits so it is a quarter of the size, and
 * splits it into parts small enough for hosts that limit file size.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { shrinkOnnx } from './lib/shrink-onnx.mjs';

const SOURCE = {
  url: 'https://huggingface.co/CoderViking/birefnet-lite-onnx/resolve/dc06453148f01ef4131f17e9b791345e32e8ee78/birefnet-lite-1024.onnx',
  sha256: '50a57872cc739192446da2a934159f957c81af8b5a161dfda8e3daa51660ca67',
};
const PART_BYTES = 16 * 1024 * 1024;
const DIR = 'public/models';
const MANIFEST = join(DIR, 'cutout.json');

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function isReady() {
  if (!existsSync(MANIFEST)) return false;
  const { source, parts } = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  return (
    source === SOURCE.sha256 &&
    parts.every(({ file, sha256: want }) => {
      const path = join(DIR, file);
      return existsSync(path) && sha256(readFileSync(path)) === want;
    })
  );
}

async function download() {
  // MODEL_FILE uses a copy you already have, for example on a machine without internet.
  if (process.env.MODEL_FILE) return readFileSync(process.env.MODEL_FILE);
  console.log('Downloading the background-removal model (200 MB, once)…');
  const res = await fetch(SOURCE.url);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

if (process.env.SKIP_MODEL) {
  console.log('– model: skipped, background removal will be unavailable in this build');
} else if (isReady()) {
  console.log('✓ model: already prepared');
} else {
  const original = await download();
  const got = sha256(original);
  if (got !== SOURCE.sha256) throw new Error(`Model hash mismatch: expected ${SOURCE.sha256}, got ${got}`);

  const model = shrinkOnnx(original);
  rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  const parts = [];
  for (let at = 0; at < model.length; at += PART_BYTES) {
    const bytes = model.subarray(at, at + PART_BYTES);
    const hash = sha256(bytes);
    const file = `cutout-${hash.slice(0, 12)}.bin`;
    writeFileSync(join(DIR, file), bytes);
    parts.push({ file, bytes: bytes.length, sha256: hash });
  }
  writeFileSync(MANIFEST, JSON.stringify({ source: SOURCE.sha256, bytes: model.length, parts }, null, 2));
  console.log(`✓ model: ${(model.length / 1e6).toFixed(0)} MB in ${parts.length} parts`);
}
