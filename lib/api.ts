import { NextResponse } from 'next/server';
import { readSession, SESSION_COOKIE, type SessionUser } from './auth';

export async function requireUser(req: Request): Promise<SessionUser | NextResponse> {
  const cookieHeader = req.headers.get('cookie') ?? '';
  const match = cookieHeader.split(/;\s*/).find((c) => c.startsWith(SESSION_COOKIE + '='));
  const raw = match ? decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)) : undefined;
  const user = await readSession(raw);
  if (!user) return NextResponse.json({ error: 'Belum masuk' }, { status: 401 });
  return user;
}

export function isResponse(x: unknown): x is NextResponse {
  return x instanceof NextResponse;
}

export function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function readJson<T = any>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}
