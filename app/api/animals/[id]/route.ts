import { NextResponse } from 'next/server';
import { requireUser, isResponse, readJson, bad, guarded } from '@/lib/api';
import { db, nowISO } from '@/lib/db';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

const STATUS = ['sehat', 'bunting', 'sakit', 'siap-jual'];

export const GET = guarded(async (req: Request, ctx: Ctx) => {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const { id } = await ctx.params;
  const d1 = await db();
  const animal = await d1.prepare('SELECT * FROM animals WHERE id = ?').bind(id).first();
  if (!animal) return bad('Ternak tidak ditemukan', 404);
  const { results } = await d1
    .prepare('SELECT * FROM health_records WHERE animal_id = ? ORDER BY recorded_at DESC')
    .bind(id)
    .all();
  return NextResponse.json({ animal, health: results ?? [] });
});

export const PATCH = guarded(async (req: Request, ctx: Ctx) => {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const { id } = await ctx.params;
  const body = await readJson(req);
  if (!body) return bad('Body kosong');

  const d1 = await db();
  const existing = await d1.prepare('SELECT * FROM animals WHERE id = ?').bind(id).first<any>();
  if (!existing) return bad('Ternak tidak ditemukan', 404);

  // The form posts camelCase; the row is snake_case. Map explicitly rather than
  // spreading, which silently produced `undefined` columns before.
  const merged = {
    tag: body.tag ?? existing.tag,
    species: body.species ?? existing.species,
    breed: body.breed ?? existing.breed,
    sex: body.sex ?? existing.sex,
    birth_date: body.birthDate ?? existing.birth_date,
    status: body.status ?? existing.status,
    paddock_id: body.paddockId !== undefined ? body.paddockId : existing.paddock_id,
    actual_weight: body.actualWeight !== undefined ? body.actualWeight : existing.actual_weight,
    notes: body.notes !== undefined ? body.notes : existing.notes,
  };

  if (!STATUS.includes(merged.status)) return bad('Status tidak valid');
  if (!['sapi', 'kambing'].includes(merged.species)) return bad('Spesies tidak valid');
  if (!['jantan', 'betina'].includes(merged.sex)) return bad('Jenis kelamin tidak valid');
  if (!merged.birth_date || Number.isNaN(Date.parse(merged.birth_date))) return bad('Tanggal lahir tidak valid');
  if (merged.actual_weight != null && (typeof merged.actual_weight !== 'number' || merged.actual_weight <= 0)) {
    return bad('Bobot harus angka positif');
  }

  try {
    await d1
      .prepare(
        `UPDATE animals SET tag = ?, species = ?, breed = ?, sex = ?, birth_date = ?, status = ?,
         paddock_id = ?, actual_weight = ?, notes = ?, updated_at = ? WHERE id = ?`,
      )
      .bind(
        String(merged.tag).trim().toUpperCase(),
        merged.species,
        merged.breed,
        merged.sex,
        merged.birth_date,
        merged.status,
        merged.paddock_id ?? null,
        merged.actual_weight ?? null,
        merged.notes ?? null,
        nowISO(),
        id,
      )
      .run();
  } catch (e: any) {
    if (String(e?.message ?? '').includes('UNIQUE')) return bad('Tag sudah dipakai ternak lain', 409);
    throw e;
  }

  const row = await d1.prepare('SELECT * FROM animals WHERE id = ?').bind(id).first();
  return NextResponse.json({ animal: row });
});

export const DELETE = guarded(async (req: Request, ctx: Ctx) => {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const { id } = await ctx.params;
  const d1 = await db();
  const res = await d1.prepare('DELETE FROM animals WHERE id = ?').bind(id).run();
  if (!res.meta.changes) return bad('Ternak tidak ditemukan', 404);
  return NextResponse.json({ ok: true });
});
