import { NextResponse } from 'next/server';
import { readSession } from '@/lib/auth';
import { getSessionCookie } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const user = await readSession(getSessionCookie(req));
    return NextResponse.json({ user });
  } catch {
    // A missing SESSION_SECRET or DB hiccup must look like "logged out",
    // not crash the whole page load.
    return NextResponse.json({ user: null });
  }
}
