import { NextResponse } from 'next/server';
import { readSession, SESSION_COOKIE } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** GET /api/me — who am I, and is registration still open? */
export async function GET(req: Request) {
  const cookieHeader = req.headers.get('cookie') ?? '';
  const match = cookieHeader.split(/;\s*/).find((c) => c.startsWith(SESSION_COOKIE + '='));
  const raw = match ? decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)) : undefined;
  const user = await readSession(raw);
  return NextResponse.json({ user });
}
