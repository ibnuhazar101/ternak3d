import { getCloudflareContext } from '@opennextjs/cloudflare';

/**
 * D1 handle.
 *
 * OpenNext requires async mode for anything that may run during static
 * generation; sync mode makes `next build` fail. Every one of our callers sits
 * inside a `force-dynamic` route handler, so awaiting here is always safe.
 */
export async function db(): Promise<D1Database> {
  const { env } = await getCloudflareContext({ async: true });
  const d1 = (env as any).DB as D1Database | undefined;
  if (!d1) throw new Error('D1 binding DB tidak ditemukan');
  return d1;
}

export function uid(prefix: string): string {
  const rnd = crypto.getRandomValues(new Uint8Array(8));
  const hex = Array.from(rnd)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${hex}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}
