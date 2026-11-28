import { NextResponse } from 'next/server';
import { requireUser, isResponse, readJson, bad, guarded } from '@/lib/api';
import { db, nowISO, uid } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const GET = guarded(async (req: Request) => {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const animalId = new URL(req.url).searchParams.get('animalId');
  const d1 = await db();
  const stmt = animalId
    ? d1.prepare('SELECT * FROM health_records WHERE animal_id = ? ORDER BY recorded_at DESC').bind(animalId)
    : d1.prepare('SELECT * FROM health_records ORDER BY recorded_at DESC LIMIT 200');
  const { results } = await stmt.all();
  return NextResponse.json({ health: results ?? [] });
});

export const POST = guarded(async (req: Request) => {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const b = await readJson<any>(req);
  if (!b?.animalId) return bad('animalId wajib');
  if (!b?.condition?.trim()) return bad('Kondisi wajib diisi');
  if (!b?.recordedAt || Number.isNaN(Date.parse(b.recordedAt))) return bad('Tanggal catatan tidak valid');
  if (b.weight != null && (typeof b.weight !== 'number' || b.weight <= 0)) return bad('Bobot harus positif');

  const d1 = await db();
  const owner = await d1.prepare('SELECT id FROM animals WHERE id = ?').bind(b.animalId).first();
  if (!owner) return bad('Ternak tidak ditemukan', 404);

  const id = uid('h');
  await d1
    .prepare(
      'INSERT INTO health_records (id, animal_id, recorded_at, weight, condition, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(id, b.animalId, b.recordedAt, b.weight ?? null, b.condition.trim(), b.notes ?? null, nowISO())
    .run();
  const row = await d1.prepare('SELECT * FROM health_records WHERE id = ?').bind(id).first();
  return NextResponse.json({ record: row }, { status: 201 });
});
