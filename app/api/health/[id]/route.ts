import { NextResponse } from 'next/server';
import { requireUser, isResponse, bad } from '@/lib/api';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** DELETE /api/health/[id] */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const { id } = await params;
  const res = await db().prepare('DELETE FROM health_records WHERE id = ?').bind(id).run();
  if (!res.meta.changes) return bad('Catatan tidak ditemukan', 404);
  return NextResponse.json({ ok: true });
}
