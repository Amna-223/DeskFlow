import Link from 'next/link';
import { formatDate } from '@/lib/format';
import { isStaff, type Role, type Ticket } from '@/lib/types';
import { EmptyState, PriorityBadge, StatusBadge } from './ui';

// Server-safe component (no hooks): used by the SSR dashboard and by the client-side tickets page.
export function TicketTable({ tickets, role }: { tickets: Ticket[]; role: Role }) {
  if (tickets.length === 0) return <EmptyState title="No tickets found" text="Try other filters or create a new ticket." />;
  const staff = isStaff(role);
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Tickets</caption>
        <thead className="bg-muted-bg text-xs uppercase text-muted">
          <tr>
            <th scope="col" className="px-4 py-3">#</th>
            <th scope="col" className="px-4 py-3">Title</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3">Priority</th>
            {staff && <th scope="col" className="px-4 py-3">Requester</th>}
            <th scope="col" className="px-4 py-3">Updated</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-card">
          {tickets.map((t) => (
            <tr key={t.id} data-testid="ticket-row">
              <td className="px-4 py-3 text-muted">#{t.number}</td>
              <td className="px-4 py-3 font-medium">
                <Link href={`/tickets/${t.id}`} className="text-primary underline-offset-2 hover:underline">
                  {t.title}
                </Link>
              </td>
              <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
              <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
              {staff && <td className="px-4 py-3">{t.createdBy?.name}</td>}
              <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(t.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
