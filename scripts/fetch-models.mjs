#!/usr/bin/env node
// Downloads CC0 GLB models used by the 3D scene into public/models/.
// Runs on `npm install` (postinstall) and before `next build`.
// Models are not committed to the repo; they are fetched at build time.
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', 'public', 'models');

const HF = 'https://huggingface.co/datasets/codepawl/quaternius-glb/resolve/main/objects';
const FLOCKBAY = 'https://api.flockbay.com/bootstrap/library/models/v1';

// Quaternius Farm Animal Pack (CC0 1.0) - animals
// Kenney Nature Kit (CC0 1.0) - scenery, self-contained colours (no external textures)
const MODELS = [
  { file: 'cow.glb', url: `${HF}/farmanimal__Cow/farmanimal__Cow.glb` },
  { file: 'sheep.glb', url: `${HF}/farmanimal__Sheep/farmanimal__Sheep.glb` },
  {
    file: 'tree_oak.glb',
    url: `${FLOCKBAY}/b3b15cb2ab38795e1084fc8b4a6a01145fd7c857c16d9eb09a2417285c815a25/tree_oak.glb`,
  },
  {
    file: 'tree_pine.glb',
    url: `${FLOCKBAY}/409cc561cc17a8cfec51e78d849ee8985734003c293e673b2e162d9bf4e3fdc4/tree_pineDefaultA.glb`,
  },
  {
    file: 'rock_large.glb',
    url: `${FLOCKBAY}/e67d327604c607be4436cb7729563a45e997bdbe9ce9c4eefa940b98d4cfcb9c/rock_largeA.glb`,
  },
];

const MIN_BYTES = 1000;

async function alreadyValid(path) {
  if (!existsSync(path)) return false;
  const buf = await readFile(path);
  // GLB magic header is "glTF"
  return buf.length > MIN_BYTES && buf.subarray(0, 4).toString('latin1') === 'glTF';
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await Promise.all(
    MODELS.map(async ({ file, url }) => {
      const dest = join(OUT, file);
      if (await alreadyValid(dest)) {
        console.log(`[models] ${file} already present`);
        return;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error(`[models] ${file} -> HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < MIN_BYTES || buf.subarray(0, 4).toString('latin1') !== 'glTF') {
        throw new Error(`[models] ${file} is not a valid GLB (${buf.length} bytes)`);
      }
      await writeFile(dest, buf);
      console.log(`[models] ${file} ${(buf.length / 1024).toFixed(1)} KB`);
    }),
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
