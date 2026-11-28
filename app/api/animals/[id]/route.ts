import { NextResponse } from 'next/server';
import { requireUser, isResponse, readJson, bad } from '@/lib/api';
import { db, nowISO } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** GET /api/animals/[id] */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const { id } = await params;
  const animal = await db().prepare('SELECT * FROM animals WHERE id = ?').bind(id).first();
  if (!animal) return bad('Ternak tidak ditemukan', 404);
  const { results } = await db()
    .prepare('SELECT * FROM health_records WHERE animal_id = ? ORDER BY recorded_at DESC')
    .bind(id)
    .all();
  return NextResponse.json({ animal, health: results ?? [] });
}

/** PATCH /api/animals/[id] */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const { id } = await params;
  const body = await readJson(req);
  if (!body) return bad('Body kosong');

  const existing = await db().prepare('SELECT * FROM animals WHERE id = ?').bind(id).first<any>();
  if (!existing) return bad('Ternak tidak ditemukan', 404);

  const merged = { ...existing, ...body };
  const STATUS = ['sehat', 'bunting', 'sakit', 'siap-jual'];
  if (!STATUS.includes(merged.status)) return bad('Status tidak valid');
  if (!['sapi', 'kambing'].includes(merged.species)) return bad('Spesies tidak valid');
  if (!['jantan', 'betina'].includes(merged.sex)) return bad('Jenis kelamin tidak valid');

  try {
    await db()
      .prepare(
        `UPDATE animals SET tag = ?, species = ?, breed = ?, sex = ?, birth_date = ?, status = ?,
         paddock_id = ?, actual_weight = ?, notes = ?, updated_at = ? WHERE id = ?`,
      )
      .bind(
        String(merged.tag).trim().toUpperCase(), merged.species, merged.breed, merged.sex,
        merged.birth_date, merged.status, merged.paddock_id ?? null,
        merged.actual_weight ?? null, merged.notes ?? null, nowISO(), id,
      )
      .run();
  } catch (e: any) {
    if (String(e?.message ?? '').includes('UNIQUE')) return bad('Tag sudah dipakai ternak lain', 409);
    return bad('Gagal memperbarui', 500);
  }
  const row = await db().prepare('SELECT * FROM animals WHERE id = ?').bind(id).first();
  return NextResponse.json({ animal: row });
}

/** DELETE /api/animals/[id] */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const { id } = await params;
  const res = await db().prepare('DELETE FROM animals WHERE id = ?').bind(id).run();
  if (!res.meta.changes) return bad('Ternak tidak ditemukan', 404);
  return NextResponse.json({ ok: true });
}
