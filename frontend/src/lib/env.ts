// Server-side only. BACKEND_URL is the backend root WITHOUT /api/v1.
export const BACKEND_URL = (process.env.BACKEND_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
export const API_BASE = `${BACKEND_URL}/api/v1`;
