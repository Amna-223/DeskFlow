// Decoding only (NO signature check): the frontend never holds the signing secret.
// The real verification happens in the backend on every API call.
export interface JwtPayload {
  sub: string;
  tid: string;
  role: string;
  exp: number;
}

export function decodeJwt(token: string | undefined | null): JwtPayload | null {
  if (!token) return null;
  const part = token.split('.')[1];
  if (!part) return null;
  try {
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
    const json = decodeURIComponent(
      atob(b64)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    const p = JSON.parse(json);
    if (typeof p.exp !== 'number' || typeof p.sub !== 'string') return null;
    return p as JwtPayload;
  } catch {
    return null;
  }
}

export function isExpired(payload: JwtPayload | null, skewSeconds = 10): boolean {
  return !payload || payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
}
