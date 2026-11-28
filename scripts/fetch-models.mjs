#!/usr/bin/env node
// Downloads CC0 GLB models used by the 3D scene into public/models/.
// Runs before `next build`.
//
// A download failure must NOT fail the build: a flaky CDN should never block a
// deploy, and the scene degrades gracefully without its props.
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', 'public', 'models');

const HF = 'https://huggingface.co/datasets/codepawl/quaternius-glb/resolve/main/objects';
const FLOCKBAY = 'https://api.flockbay.com/bootstrap/library/models/v1';

const MODELS = [
  { file: 'cow.glb', url: `${HF}/farmanimal__Cow/farmanimal__Cow.glb` },
  { file: 'sheep.glb', url: `${HF}/farmanimal__Sheep/farmanimal__Sheep.glb` },
  { file: 'tree_oak.glb', url: `${FLOCKBAY}/b3b15cb2ab38795e1084fc8b4a6a01145fd7c857c16d9eb09a2417285c815a25/tree_oak.glb` },
  { file: 'tree_pine.glb', url: `${FLOCKBAY}/409cc561cc17a8cfec51e78d849ee8985734003c293e673b2e162d9bf4e3fdc4/tree_pineDefaultA.glb` },
  { file: 'rock_large.glb', url: `${FLOCKBAY}/e67d327604c607be4436cb7729563a45e997bdbe9ce9c4eefa940b98d4cfcb9c/rock_largeA.glb` },
];

const MIN_BYTES = 1000;
const TIMEOUT_MS = 20000;

async function alreadyValid(path) {
  if (!existsSync(path)) return false;
  const buf = await readFile(path);
  return buf.length > MIN_BYTES && buf.subarray(0, 4).toString('latin1') === 'glTF';
}

async function download(m) {
  const dest = join(OUT, m.file);
  if (await alreadyValid(dest)) {
    console.log(`[models] ${m.file} already present`);
    return true;
  }
  try {
    const res = await fetch(m.url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < MIN_BYTES || buf.subarray(0, 4).toString('latin1') !== 'glTF') {
      throw new Error(`bukan GLB valid (${buf.length} bytes)`);
    }
    await writeFile(dest, buf);
    console.log(`[models] ${m.file} ${(buf.length / 1024).toFixed(1)} KB`);
    return true;
  } catch (err) {
    console.warn(`[models] LEWATI ${m.file}: ${err.message}`);
    return false;
  }
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const results = await Promise.all(MODELS.map(download));
  console.log(`[models] ${results.filter(Boolean).length}/${MODELS.length} siap`);
}

main().catch((err) => console.warn('[models] Gagal total:', err.message));
