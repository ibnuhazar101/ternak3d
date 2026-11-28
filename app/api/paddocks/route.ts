import { NextResponse } from 'next/server';
import { requireUser, isResponse, readJson, bad, guarded } from '@/lib/api';
import { db, nowISO } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const GET = guarded(async (req: Request) => {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const d1 = await db();
  const { results } = await d1.prepare('SELECT * FROM paddocks ORDER BY code ASC').all();
  return NextResponse.json({ paddocks: results ?? [] });
});

export const POST = guarded(async (req: Request) => {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const b = await readJson<any>(req);
  if (!b?.code?.trim()) return bad('Kode kandang wajib');
  if (!b?.name?.trim()) return bad('Nama kandang wajib');
  if (!['sapi', 'kambing'].includes(b?.species)) return bad('Spesies tidak valid');
  for (const k of ['x', 'z', 'width', 'depth']) {
    if (typeof b[k] !== 'number' || !Number.isFinite(b[k])) return bad(`${k} harus angka`);
  }
  if (b.width <= 0 || b.depth <= 0) return bad('Ukuran kandang harus positif');

  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const d1 = await db();
  try {
    await d1
      .prepare(
        'INSERT INTO paddocks (id, code, name, species, x, z, width, depth, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(id, b.code.trim().toUpperCase(), b.name.trim(), b.species, b.x, b.z, b.width, b.depth, nowISO())
      .run();
  } catch (e: any) {
    if (String(e?.message ?? '').includes('UNIQUE')) return bad('Kode kandang sudah ada', 409);
    throw e;
  }
  const row = await d1.prepare('SELECT * FROM paddocks WHERE id = ?').bind(id).first();
  return NextResponse.json({ paddock: row }, { status: 201 });
});
