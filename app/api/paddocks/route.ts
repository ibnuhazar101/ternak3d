import { NextResponse } from 'next/server';
import { requireUser, isResponse, readJson, bad } from '@/lib/api';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** GET /api/paddocks */
export async function GET(req: Request) {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const { results } = await db().prepare('SELECT * FROM paddocks ORDER BY code ASC').all();
  return NextResponse.json({ paddocks: results ?? [] });
}

/** POST /api/paddocks */
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const b = await readJson<any>(req);
  if (!b?.code?.trim()) return bad('Kode kandang wajib');
  if (!b?.name?.trim()) return bad('Nama kandang wajib');
  if (!['sapi', 'kambing'].includes(b?.species)) return bad('Spesies tidak valid');
  const nums = ['x', 'z', 'width', 'depth'];
  for (const k of nums) {
    if (typeof b[k] !== 'number' || !Number.isFinite(b[k])) return bad(`${k} harus angka`);
  }
  if (b.width <= 0 || b.depth <= 0) return bad('Ukuran kandang harus positif');

  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  try {
    await db()
      .prepare('INSERT INTO paddocks (id, code, name, species, x, z, width, depth, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, b.code.trim().toUpperCase(), b.name.trim(), b.species, b.x, b.z, b.width, b.depth, new Date().toISOString())
      .run();
  } catch (e: any) {
    if (String(e?.message ?? '').includes('UNIQUE')) return bad('Kode kandang sudah ada', 409);
    return bad('Gagal menyimpan', 500);
  }
  const row = await db().prepare('SELECT * FROM paddocks WHERE id = ?').bind(id).first();
  return NextResponse.json({ paddock: row }, { status: 201 });
}
