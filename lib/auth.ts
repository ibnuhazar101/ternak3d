import { db, nowISO, uid } from './db';

const ITERATIONS = 100_000;
const SESSION_DAYS = 14;

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

function b64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function unb64(s: string): Uint8Array {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

function toBase64Url(s: string): string {
  return s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function randomToken(bytes = 24): string {
  const arr = crypto.getRandomValues(new Uint8Array(bytes));
  return toBase64Url(b64(arr));
}

export async function hashPassword(password: string, saltB64?: string) {
  const salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    key,
    256,
  );
  return { hash: b64(bits), salt: b64(salt) };
}

async function hmac(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    'HMAC',
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return toBase64Url(b64(sig));
}

/**
 * SESSION_SECRET lives in Worker secrets. We fail loudly rather than silently
 * falling back to a hard-coded value, which would make every session forgeable.
 */
function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    throw new Error('SESSION_SECRET belum diset (minimal 16 karakter)');
  }
  return s;
}

/** Constant-time comparison over two strings of possibly equal length. */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSession(userId: string): Promise<string> {
  const id = randomToken(18);
  const expiresAt = Date.now() + SESSION_DAYS * 86400_000;
  const d1 = await db();
  await d1
    .prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(id, userId, expiresAt)
    .run();
  return `${id}.${await hmac(secret(), id)}`;
}

export async function readSession(cookie: string | undefined): Promise<SessionUser | null> {
  if (!cookie) return null;
  const dot = cookie.lastIndexOf('.');
  if (dot <= 0) return null;
  const id = cookie.slice(0, dot);
  const sig = cookie.slice(dot + 1);

  if (!timingSafeEqual(sig, await hmac(secret(), id))) return null;

  const d1 = await db();
  const row = await d1
    .prepare(
      'SELECT u.id, u.email, u.name, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?',
    )
    .bind(id)
    .first<{ id: string; email: string; name: string; expires_at: number }>();

  if (!row) return null;
  if (row.expires_at < Date.now()) {
    await d1.prepare('DELETE FROM sessions WHERE id = ?').bind(id).run();
    return null;
  }
  return { id: row.id, email: row.email, name: row.name };
}

export async function destroySession(cookie: string | undefined) {
  if (!cookie) return;
  const dot = cookie.lastIndexOf('.');
  if (dot <= 0) return;
  const d1 = await db();
  await d1.prepare('DELETE FROM sessions WHERE id = ?').bind(cookie.slice(0, dot)).run();
}

export async function verifyLogin(email: string, password: string): Promise<SessionUser | null> {
  const d1 = await db();
  const row = await d1
    .prepare('SELECT id, email, name, pass_hash, pass_salt FROM users WHERE email = ?')
    .bind(email.trim().toLowerCase())
    .first<{ id: string; email: string; name: string; pass_hash: string; pass_salt: string }>();
  if (!row) return null;

  const { hash } = await hashPassword(password, row.pass_salt);
  const a = unb64(hash);
  const b = unb64(row.pass_hash);
  if (a.length !== b.length) return null;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff !== 0) return null;
  return { id: row.id, email: row.email, name: row.name };
}

export async function createUser(email: string, name: string, password: string): Promise<SessionUser> {
  const d1 = await db();
  const normalized = email.trim().toLowerCase();
  const existing = await d1.prepare('SELECT id FROM users WHERE email = ?').bind(normalized).first();
  if (existing) throw new Error('Email sudah terdaftar');

  const { hash, salt } = await hashPassword(password);
  const id = uid('u');
  await d1
    .prepare('INSERT INTO users (id, email, name, pass_hash, pass_salt, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, normalized, name.trim(), hash, salt, nowISO())
    .run();
  return { id, email: normalized, name: name.trim() };
}

export const SESSION_COOKIE = 'ternak_session';
export const SESSION_MAX_AGE = SESSION_DAYS * 86400;
