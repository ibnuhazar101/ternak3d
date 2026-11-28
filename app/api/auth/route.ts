import { NextResponse } from 'next/server';
import { createSession, createUser, destroySession, SESSION_COOKIE, SESSION_MAX_AGE, verifyLogin } from '@/lib/auth';
import { bad, readJson } from '@/lib/api';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** POST /api/auth — action: login | register | logout */
export async function POST(req: Request) {
  const body = await readJson<{ action?: string; email?: string; password?: string; name?: string }>(req);
  if (!body?.action) return bad('action wajib diisi');

  if (body.action === 'logout') {
    const cookieHeader = req.headers.get('cookie') ?? '';
    const match = cookieHeader.split(/;\s*/).find((c) => c.startsWith(SESSION_COOKIE + '='));
    if (match) await destroySession(decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)));
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
    return res;
  }

  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';
  if (!email || !password) return bad('Email dan password wajib diisi');

  if (body.action === 'register') {
    // Bootstrap only: registration is open while the users table is empty.
    const count = await db().prepare('SELECT COUNT(*) AS n FROM users').first<{ n: number }>();
    if ((count?.n ?? 0) > 0) return bad('Pendaftaran ditutup. Minta admin menambahkan akun.', 403);
    if (password.length < 8) return bad('Password minimal 8 karakter');
    if (!body.name?.trim()) return bad('Nama wajib diisi');
    const user = await createUser(email, body.name, password);
    const token = await createSession(user.id);
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE, token, {
      path: '/', httpOnly: true, sameSite: 'lax', secure: true, maxAge: SESSION_MAX_AGE,
    });
    return res;
  }

  if (body.action === 'login') {
    const user = await verifyLogin(email, password);
    if (!user) return bad('Email atau password salah', 401);
    const token = await createSession(user.id);
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE, token, {
      path: '/', httpOnly: true, sameSite: 'lax', secure: true, maxAge: SESSION_MAX_AGE,
    });
    return res;
  }

  return bad('action tidak dikenal');
}
