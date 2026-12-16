import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_COOKIE, REFRESH_COOKIE, clearAuthCookies, setAuthCookies, type TokenPair } from '@/lib/auth-cookies';
import { decodeJwt, isExpired } from '@/lib/jwt';

// Route protection + silent token refresh (runs before every matched request).
//  - valid access cookie                       -> continue
//  - access missing/expired, refresh cookie ok -> call POST /auth/refresh, store the NEW tokens, continue
//  - nothing works                             -> pages go to /login, API calls get 401 JSON
// The middleware only decides "is there a usable session". Pages and the backend check it again.
const BACKEND = (process.env.BACKEND_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

type Refreshed = TokenPair | null;
// The browser often fires several requests at once. The backend rotates refresh tokens (a used one is
// revoked), so parallel refreshes with the same token would look like token theft. We share ONE refresh call.
const inflight = new Map<string, { at: number; promise: Promise<Refreshed> }>();

function refreshOnce(refreshToken: string): Promise<Refreshed> {
  const now = Date.now();
  for (const [k, v] of inflight) if (now - v.at > 15_000) inflight.delete(k);
  const existing = inflight.get(refreshToken);
  if (existing) return existing.promise;
  const promise = (async (): Promise<Refreshed> => {
    try {
      const res = await fetch(`${BACKEND}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const b = (await res.json()) as TokenPair;
      return b.accessToken && b.refreshToken ? { accessToken: b.accessToken, refreshToken: b.refreshToken } : null;
    } catch {
      return null;
    }
  })();
  inflight.set(refreshToken, { at: now, promise });
  return promise;
}

function withCookies(req: NextRequest, tokens: TokenPair): Headers {
  // Make the new tokens visible to the server components of THIS request too.
  const jar = new Map<string, string>();
  for (const part of (req.headers.get('cookie') ?? '').split(/;\s*/)) {
    const i = part.indexOf('=');
    if (i > 0) jar.set(part.slice(0, i), part.slice(i + 1));
  }
  jar.set(ACCESS_COOKIE, tokens.accessToken);
  jar.set(REFRESH_COOKIE, tokens.refreshToken);
  const headers = new Headers(req.headers);
  headers.set('cookie', [...jar].map(([k, v]) => `${k}=${v}`).join('; '));
  return headers;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith('/api/');
  const isAuthPage = pathname === '/login' || pathname === '/register';

  const access = req.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;

  let loggedIn = !isExpired(decodeJwt(access), 5);
  let next: NextResponse | null = null;

  if (!loggedIn && refresh) {
    const tokens = await refreshOnce(refresh);
    if (tokens) {
      loggedIn = true;
      next = NextResponse.next({ request: { headers: withCookies(req, tokens) } });
      setAuthCookies(next.cookies, tokens);
    }
  }

  if (isAuthPage) {
    if (loggedIn) return NextResponse.redirect(new URL('/dashboard', req.url));
    const res = NextResponse.next();
    if (refresh && !loggedIn) clearAuthCookies(res.cookies); // dead refresh token: start clean
    return res;
  }

  if (!loggedIn) {
    if (isApi) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Please sign in again.' } }, { status: 401 });
    const url = new URL('/login', req.url);
    url.searchParams.set('from', pathname);
    const res = NextResponse.redirect(url);
    if (refresh) clearAuthCookies(res.cookies);
    return res;
  }

  return next ?? NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/tickets/:path*', '/admin/:path*', '/api/proxy/:path*', '/api/auth/socket-token', '/login', '/register'],
};
