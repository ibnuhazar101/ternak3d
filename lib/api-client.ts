'use client';

import type { Animal, Paddock, HealthRecord } from './types';

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    credentials: 'same-origin',
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const msg = data?.error ?? `Permintaan gagal (${res.status})`;
    const err = new Error(msg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  me: () => call<{ user: { id: string; email: string; name: string } | null }>('/api/me'),

  login: (email: string, password: string) =>
    call<{ user: any }>('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'login', email, password }) }),

  register: (email: string, name: string, password: string) =>
    call<{ user: any }>('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'register', email, name, password }) }),

  logout: () => call<{ ok: true }>('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'logout' }) }),

  animals: () => call<{ animals: Animal[] }>('/api/animals'),
  createAnimal: (body: Partial<Animal>) =>
    call<{ animal: Animal }>('/api/animals', { method: 'POST', body: JSON.stringify(body) }),
  updateAnimal: (id: string, body: Partial<Animal>) =>
    call<{ animal: Animal }>(`/api/animals/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteAnimal: (id: string) => call<{ ok: true }>(`/api/animals/${id}`, { method: 'DELETE' }),

  paddocks: () => call<{ paddocks: Paddock[] }>('/api/paddocks'),

  health: (animalId: string) =>
    call<{ health: HealthRecord[] }>(`/api/health?animalId=${encodeURIComponent(animalId)}`),
  createHealth: (body: { animalId: string; recordedAt: string; weight?: number | null; condition: string; notes?: string }) =>
    call<{ record: HealthRecord }>('/api/health', { method: 'POST', body: JSON.stringify(body) }),
  deleteHealth: (id: string) => call<{ ok: true }>(`/api/health/${id}`, { method: 'DELETE' }),
};
