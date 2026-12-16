import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { TicketTable } from '@/components/ticket-table';
import { PageHeader, StatCard } from '@/components/ui';
import { backendJson } from '@/lib/backend';
import { ApiError } from '@/lib/errors';
import { requireSession } from '@/lib/session';
import { STATUSES, STATUS_LABEL, type Paginated, type Stats, type Ticket } from '@/lib/types';

export const metadata: Metadata = { title: 'Dashboard' };
// SSR: rendered on the server for every request, because it shows live, per-user data behind a login.
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const { user } = await requireSession();
  let stats: Stats;
  let recent: Paginated<Ticket>;
  try {
    [stats, recent] = await Promise.all([
      backendJson<Stats>('/stats'),
      backendJson<Paginated<Ticket>>('/tickets?limit=5&sort=-createdAt'),
    ]);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) redirect('/login?expired=1');
    throw err;
  }

  return (
    <>
      <PageHeader title={`Welcome, ${user.name}`} />
      <section aria-labelledby="stats-title" className="mb-8">
        <h2 id="stats-title" className="mb-3 text-lg font-semibold">{user.role === 'customer' ? 'Your tickets' : 'Tickets of your company'}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Total" value={stats.total} />
          {STATUSES.map((s) => <StatCard key={s} label={STATUS_LABEL[s]} value={stats.byStatus[s] ?? 0} status={s} />)}
        </div>
      </section>
      <section aria-labelledby="recent-title">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-title" className="text-lg font-semibold">Five most recent tickets</h2>
          <Link href="/tickets" className="text-sm font-semibold text-primary underline-offset-2 hover:underline">View all</Link>
        </div>
        <TicketTable tickets={recent.data} role={user.role} />
      </section>
    </>
  );
}
