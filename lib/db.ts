import { getCloudflareContext } from '@opennextjs/cloudflare';

export function db(): D1Database {
  const { env } = getCloudflareContext();
  const d1 = (env as any).DB as D1Database | undefined;
  if (!d1) throw new Error('D1 binding DB tidak ditemukan');
  return d1;
}

export function uid(prefix: string): string {
  const rnd = crypto.getRandomValues(new Uint8Array(8));
  const hex = Array.from(rnd).map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}
