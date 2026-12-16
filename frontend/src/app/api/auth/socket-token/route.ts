import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ACCESS_COOKIE } from '@/lib/auth-cookies';
import { decodeJwt, isExpired } from '@/lib/jwt';

// Socket.IO connects from the browser straight to the backend (a WebSocket cannot go through Vercel),
// so the page needs a token for the handshake. We hand out the SAME short-lived (15 min) access token,
// only to a logged-in user, only into memory (never localStorage), and never the refresh token.
export const dynamic = 'force-dynamic';

export async function GET() {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token || isExpired(decodeJwt(token))) {
    return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Please sign in again.' } }, { status: 401 });
  }
  return NextResponse.json({ token }, { headers: { 'Cache-Control': 'no-store' } });
}
