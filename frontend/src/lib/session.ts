import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { backendFetch } from './backend';
import { ACCESS_COOKIE } from './auth-cookies';
import { decodeJwt, isExpired } from './jwt';
import type { Role, Session } from './types';

// The session is checked on the SERVER for every request that needs it:
//  1. an access-token cookie must exist and not be expired (the middleware refreshes it before we get here), and
//  2. the backend must accept it: GET /auth/me verifies the signature and returns the CURRENT user and role.
// So the role used for authorization comes from the database, not from the (decodable) cookie.
// cache() = at most one /auth/me call per request, however many components ask for the session.
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (isExpired(decodeJwt(token))) return null;
  let res: Response;
  try {
    res = await backendFetch('/auth/me');
  } catch {
    return null;
  }
  if (!res.ok) return null;
  const u = (await res.json()) as { id: string; name: string; email: string; role: Role; tenantId: string };
  return { user: { id: u.id, name: u.name, email: u.email, role: u.role, tenantId: u.tenantId } };
});

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect('/login');
  return session;
}
