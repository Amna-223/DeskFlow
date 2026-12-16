'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { API_BASE } from '@/lib/env';
import { ACCESS_COOKIE, REFRESH_COOKIE, clearAuthCookies, setAuthCookies } from '@/lib/auth-cookies';
import { ApiError, toApiError } from '@/lib/errors';
import { fieldErrors, loginSchema, registerSchema } from '@/lib/schemas';

export type ActionState = { ok: false; message?: string; fieldErrors?: Record<string, string> } | { ok: true };

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: { id: string; name: string; email: string };
}

async function callBackend(path: string, payload: unknown): Promise<AuthResponse> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(502, 'BACKEND_UNAVAILABLE', 'The server is not reachable. Please try again in a moment.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw toApiError(res.status, body);
  return body as AuthResponse;
}

async function finish(data: AuthResponse, from?: string): Promise<never> {
  setAuthCookies(await cookies(), data, { name: data.user.name, email: data.user.email });
  // only allow redirects inside our own site
  redirect(from && from.startsWith('/') && !from.startsWith('//') ? from : '/dashboard');
}

function toState(err: unknown): ActionState {
  if (err instanceof ApiError) {
    return { ok: false, message: err.message, fieldErrors: Object.keys(err.fieldErrors).length ? err.fieldErrors : undefined };
  }
  throw err; // redirect() works by throwing: let it through
}

export async function loginAction(input: unknown, from?: string): Promise<ActionState> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  try {
    return await finish(await callBackend('/auth/login', parsed.data), from);
  } catch (err) {
    return toState(err);
  }
}

export async function registerAction(input: unknown): Promise<ActionState> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  try {
    return await finish(await callBackend('/auth/register', parsed.data));
  } catch (err) {
    return toState(err);
  }
}

export async function logoutAction(): Promise<void> {
  const jar = await cookies();
  const refreshToken = jar.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    // revoke the refresh token on the server; ignore network errors, the cookies are cleared anyway
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    }).catch(() => null);
  }
  jar.delete(ACCESS_COOKIE);
  clearAuthCookies(jar);
  redirect('/login');
}
