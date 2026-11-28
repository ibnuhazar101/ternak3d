import { NextResponse } from 'next/server';
import { requireUser, isResponse, bad, guarded } from '@/lib/api';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = guarded(async (req: Request, ctx: Ctx) => {
  const user = await requireUser(req);
  if (isResponse(user)) return user;
  const { id } = await ctx.params;
  const d1 = await db();
  const res = await d1.prepare('DELETE FROM health_records WHERE id = ?').bind(id).run();
  if (!res.meta.changes) return bad('Catatan tidak ditemukan', 404);
  return NextResponse.json({ ok: true });
});
