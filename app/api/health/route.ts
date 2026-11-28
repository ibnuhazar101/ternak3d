import { NextResponse } from 'next/server';
import { requireUser, isResponse, readJson, bad } from '@/lib/api';
import { db, nowISO, uid } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** GET /api/health?animalId=xxx */
export async function GET(req: Request) {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const animalId = new URL(req.url).searchParams.get('animalId');
  const stmt = animalId
    ? db().prepare('SELECT * FROM health_records WHERE animal_id = ? ORDER BY recorded_at DESC').bind(animalId)
    : db().prepare('SELECT * FROM health_records ORDER BY recorded_at DESC LIMIT 200');
  const { results } = await stmt.all();
  return NextResponse.json({ health: results ?? [] });
}

/** POST /api/health */
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const b = await readJson<any>(req);
  if (!b?.animalId) return bad('animalId wajib');
  if (!b?.condition?.trim()) return bad('Kondisi wajib diisi');
  if (!b?.recordedAt || Number.isNaN(Date.parse(b.recordedAt))) return bad('Tanggal catatan tidak valid');
  if (b.weight != null && (typeof b.weight !== 'number' || b.weight <= 0)) return bad('Bobot harus positif');

  const owner = await db().prepare('SELECT id FROM animals WHERE id = ?').bind(b.animalId).first();
  if (!owner) return bad('Ternak tidak ditemukan', 404);

  const id = uid('h');
  await db()
    .prepare('INSERT INTO health_records (id, animal_id, recorded_at, weight, condition, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(id, b.animalId, b.recordedAt, b.weight ?? null, b.condition.trim(), b.notes ?? null, nowISO())
    .run();
  const row = await db().prepare('SELECT * FROM health_records WHERE id = ?').bind(id).first();
  return NextResponse.json({ record: row }, { status: 201 });
}
