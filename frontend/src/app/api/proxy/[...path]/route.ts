import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { API_BASE } from '@/lib/env';
import { ACCESS_COOKIE } from '@/lib/auth-cookies';

// Backend-for-frontend proxy. The browser calls /api/proxy/tickets ... ; we add the access token that
// lives in the httpOnly cookie and forward the request. Only the paths below can be reached.
const ALLOWED = new Set(['tickets', 'stats', 'users']);

async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  if (!path?.length || !ALLOWED.has(path[0])) {
    return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Unknown API path' } }, { status: 404 });
  }

  // CSRF defence in depth (cookies are also SameSite=Lax): a write must come from our own site.
  if (req.method !== 'GET') {
    const origin = req.headers.get('origin');
    if (origin && new URL(origin).host !== req.headers.get('host')) {
      return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Cross-site request blocked' } }, { status: 403 });
    }
  }

  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Please sign in again.' } }, { status: 401 });

  const url = `${API_BASE}/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`;
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  const init: RequestInit = { method: req.method, headers, cache: 'no-store' };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    headers['Content-Type'] = 'application/json';
    init.body = await req.text();
  }

  let upstream: Response;
  try {
    upstream = await fetch(url, init);
  } catch {
    return NextResponse.json({ error: { code: 'BACKEND_UNAVAILABLE', message: 'The backend is not reachable.' } }, { status: 502 });
  }

  const out = new Headers();
  for (const h of ['content-type', 'x-cache', 'retry-after', 'x-correlation-id']) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  return new NextResponse(upstream.status === 204 ? null : await upstream.text(), { status: upstream.status, headers: out });
}

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
