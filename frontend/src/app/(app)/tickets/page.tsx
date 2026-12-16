import type { Metadata } from 'next';
import { TicketsView } from '@/components/tickets-view';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Tickets' };

// The page itself is a thin server component (session check). The data is fetched in the browser
// by <TicketsView> with TanStack Query, as the assignment requires for this page.
export default async function TicketsPage() {
  const { user } = await requireSession();
  return <TicketsView role={user.role} />;
}
