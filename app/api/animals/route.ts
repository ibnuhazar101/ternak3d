import { NextResponse } from 'next/server';
import { requireUser, isResponse, readJson, bad, guarded } from '@/lib/api';
import { db, nowISO, uid } from '@/lib/db';

export const dynamic = 'force-dynamic';

const SPECIES = ['sapi', 'kambing'];
const SEX = ['jantan', 'betina'];
const STATUS = ['sehat', 'bunting', 'sakit', 'siap-jual'];

function validate(b: any): string | null {
  if (!b) return 'Body kosong';
  if (!b.tag?.trim()) return 'Tag wajib diisi';
  if (!SPECIES.includes(b.species)) return 'Spesies tidak valid';
  if (!b.breed?.trim()) return 'Bangsa wajib diisi';
  if (!SEX.includes(b.sex)) return 'Jenis kelamin tidak valid';
  if (!b.birthDate || Number.isNaN(Date.parse(b.birthDate))) return 'Tanggal lahir tidak valid';
  if (!STATUS.includes(b.status)) return 'Status tidak valid';
  if (b.actualWeight != null && (typeof b.actualWeight !== 'number' || b.actualWeight <= 0)) {
    return 'Bobot harus angka positif';
  }
  return null;
}

export const GET = guarded(async (req: Request) => {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const d1 = await db();
  const { results } = await d1.prepare('SELECT * FROM animals ORDER BY tag ASC').all();
  return NextResponse.json({ animals: results ?? [] });
});

export const POST = guarded(async (req: Request) => {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const body = await readJson(req);
  const err = validate(body);
  if (err) return bad(err);

  const id = uid('a');
  const ts = nowISO();
  const d1 = await db();
  try {
    await d1
      .prepare(
        `INSERT INTO animals (id, tag, species, breed, sex, birth_date, status, paddock_id, actual_weight, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        body!.tag.trim().toUpperCase(),
        body!.species,
        body!.breed.trim(),
        body!.sex,
        body!.birthDate,
        body!.status,
        body!.paddockId ?? null,
        body!.actualWeight ?? null,
        body!.notes ?? null,
        ts,
        ts,
      )
      .run();
  } catch (e: any) {
    if (String(e?.message ?? '').includes('UNIQUE')) return bad('Tag sudah dipakai ternak lain', 409);
    throw e;
  }
  const row = await d1.prepare('SELECT * FROM animals WHERE id = ?').bind(id).first();
  return NextResponse.json({ animal: row }, { status: 201 });
});
