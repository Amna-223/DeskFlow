import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { TicketDetail } from '@/components/ticket-detail';
import { backendFetch } from '@/lib/backend';
import { toApiError } from '@/lib/errors';
import { requireSession } from '@/lib/session';
import type { Comment, Paginated, Ticket } from '@/lib/types';

export const metadata: Metadata = { title: 'Ticket' };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await requireSession();
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  const res = await backendFetch(`/tickets/${id}`);
  if (res.status === 404) notFound(); // also what a customer gets for someone else's ticket / another tenant
  if (res.status === 401) redirect('/login?expired=1');
  if (!res.ok) throw toApiError(res.status, await res.json().catch(() => null));
  const ticket = (await res.json()) as Ticket;

  const cRes = await backendFetch(`/tickets/${id}/comments?limit=100`);
  const comments: Paginated<Comment> = cRes.ok
    ? await cRes.json()
    : { data: [], meta: { page: 1, limit: 100, total: 0, totalPages: 0 } };

  return <TicketDetail initialTicket={ticket} initialComments={comments} role={user.role} />;
}
