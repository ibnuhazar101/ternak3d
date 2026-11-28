// Downloads the CC0 reference models into public/models/ if missing.
// Source: Quaternius Farm Animal Pack (CC0 1.0) via the codepawl/quaternius-glb mirror.
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'models');
const BASE =
  'https://huggingface.co/datasets/codepawl/quaternius-glb/resolve/main/engine';

const MODELS = [
  { file: 'cow.glb', url: `${BASE}/farmanimal__Cow/farmanimal__Cow.glb` },
  { file: 'sheep.glb', url: `${BASE}/farmanimal__Sheep/farmanimal__Sheep.glb` },
];

await mkdir(outDir, { recursive: true });

for (const { file, url } of MODELS) {
  const target = join(outDir, file);
  try {
    const s = await stat(target);
    if (s.size > 10_000) {
      console.log(`[models] ${file} already present (${s.size} bytes)`);
      continue;
    }
  } catch {
    // not there yet
  }
  console.log(`[models] downloading ${file} ...`);
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) {
    console.warn(`[models] failed ${file}: HTTP ${res.status} (app will fall back to primitive shapes)`);
    continue;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(target, buf);
  console.log(`[models] saved ${file} (${buf.length} bytes)`);
}
