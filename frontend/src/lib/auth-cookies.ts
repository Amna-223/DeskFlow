// httpOnly cookie handling shared by the login action, the logout action and the middleware.
// Tokens are NEVER written to localStorage / sessionStorage and JavaScript in the browser cannot read these cookies.
import { decodeJwt } from './jwt';

export const ACCESS_COOKIE = 'df_access';
export const REFRESH_COOKIE = 'df_refresh';
export const USER_COOKIE = 'df_user';

export const REFRESH_MAX_AGE = 60 * 60 * 24 * 7; // matches the backend REFRESH_TTL_DAYS=7

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

type CookieWriter = {
  set: (name: string, value: string, options: Record<string, unknown>) => unknown;
  delete: (name: string) => unknown;
};

const base = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

export function setAuthCookies(jar: CookieWriter, tokens: TokenPair, user?: { name: string; email: string }) {
  const exp = decodeJwt(tokens.accessToken)?.exp;
  const accessAge = exp ? Math.max(1, exp - Math.floor(Date.now() / 1000)) : 15 * 60;
  jar.set(ACCESS_COOKIE, tokens.accessToken, { ...base(), maxAge: accessAge });
  jar.set(REFRESH_COOKIE, tokens.refreshToken, { ...base(), maxAge: REFRESH_MAX_AGE });
  if (user) jar.set(USER_COOKIE, encodeURIComponent(JSON.stringify(user)), { ...base(), maxAge: REFRESH_MAX_AGE });
}

export function clearAuthCookies(jar: CookieWriter) {
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
  jar.delete(USER_COOKIE);
}
