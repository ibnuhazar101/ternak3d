import { NextResponse } from 'next/server';
import { readSession, SESSION_COOKIE, type SessionUser } from './auth';

function cookieValue(req: Request, name: string): string | undefined {
  const header = req.headers.get('cookie') ?? '';
  const match = header.split(/;\s*/).find((c) => c.startsWith(name + '='));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}

export async function requireUser(req: Request): Promise<SessionUser | NextResponse> {
  return (await readSession(cookieValue(req, SESSION_COOKIE))) ?? unauthorised();
}

export function getSessionCookie(req: Request): string | undefined {
  return cookieValue(req, SESSION_COOKIE);
}

export function unauthorised() {
  return NextResponse.json({ error: 'Belum masuk' }, { status: 401 });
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

/** Wrap a handler so unexpected errors become JSON, never an HTML error page. */
export function guarded(handler: (req: any, ctx: any) => Promise<Response>) {
  return async (req: any, ctx: any) => {
    try {
      return await handler(req, ctx);
    } catch (e: any) {
      const message = e?.message ?? 'Kesalahan server';
      return NextResponse.json({ error: message }, { status: 500 });
    }
  };
}
