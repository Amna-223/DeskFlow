// Browser-side API client. It talks to OUR Next.js route handler (/api/proxy/*), which adds the
// access token from the httpOnly cookie and forwards the call to the backend.
// Because of that the browser JavaScript never sees or stores a token for REST calls.
import { ApiError, toApiError } from './errors';
import type { Comment, Paginated, Stats, Status, Ticket, User, Role } from './types';

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  let res: Response;
  try {
    res = await fetch(`/api/proxy${path}`, { ...init, headers, credentials: 'same-origin' });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection.');
  }
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && typeof window !== 'undefined') {
    window.location.assign('/login?expired=1');
  }
  if (!res.ok) throw toApiError(res.status, body);
  return body as T;
}

export interface TicketFilters {
  status?: Status | '';
  priority?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export function ticketsQuery(f: TicketFilters): string {
  const p = new URLSearchParams();
  if (f.status) p.set('status', f.status);
  if (f.priority) p.set('priority', f.priority);
  if (f.q?.trim()) p.set('q', f.q.trim());
  p.set('page', String(f.page ?? 1));
  p.set('limit', String(f.limit ?? 10));
  return p.toString();
}

export const api = {
  tickets: (f: TicketFilters) => request<Paginated<Ticket>>(`/tickets?${ticketsQuery(f)}`),
  ticket: (id: string) => request<Ticket>(`/tickets/${id}`),
  comments: (id: string) => request<Paginated<Comment>>(`/tickets/${id}/comments?limit=100`),
  addComment: (id: string, body: string) =>
    request<Comment>(`/tickets/${id}/comments`, { method: 'POST', body: JSON.stringify({ body }) }),
  updateStatus: (id: string, status: Status) =>
    request<Ticket>(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  stats: () => request<Stats>('/stats'),
  users: () => request<Paginated<User>>('/users?limit=100'),
  updateRole: (id: string, role: Role) =>
    request<User>(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
};
