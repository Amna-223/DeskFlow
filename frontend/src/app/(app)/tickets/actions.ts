'use server';

import { revalidatePath } from 'next/cache';
import { backendFetch } from '@/lib/backend';
import { requireSession } from '@/lib/session';
import { toApiError } from '@/lib/errors';
import { fieldErrors, ticketSchema } from '@/lib/schemas';
import type { Ticket } from '@/lib/types';

export type CreateTicketResult =
  | { ok: true; ticket: Ticket }
  | { ok: false; message?: string; fieldErrors?: Record<string, string> };

// Ticket creation is a Server Action (requirement). It runs on the server: it re-checks the session,
// validates the input again with zod (never trust the client), and calls the backend with the cookie token.
export async function createTicketAction(input: unknown): Promise<CreateTicketResult> {
  await requireSession();
  const parsed = ticketSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  let res: Response;
  try {
    res = await backendFetch('/tickets', { method: 'POST', body: JSON.stringify(parsed.data) });
  } catch {
    return { ok: false, message: 'The server is not reachable. Please try again.' };
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = toApiError(res.status, body);
    return { ok: false, message: err.message, fieldErrors: Object.keys(err.fieldErrors).length ? err.fieldErrors : undefined };
  }
  revalidatePath('/dashboard'); // the SSR dashboard shows the five most recent tickets
  return { ok: true, ticket: body as Ticket };
}
