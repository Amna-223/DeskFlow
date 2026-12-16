'use client';

import { useEffect, useState } from 'react';
import { useTickets } from '@/hooks/use-tickets';
import { PRIORITIES, STATUSES, STATUS_LABEL, type Role } from '@/lib/types';
import { NewTicketDialog } from './new-ticket-dialog';
import { TicketTable } from './ticket-table';
import { Button, FormError, PageHeader, Select, Skeleton } from './ui';

// Client component: the list is fetched in the browser with TanStack Query (filters, search, pagination).
export function TicketsView({ role }: { role: Role }) {
  const [status, setStatus] = useState<'' | (typeof STATUSES)[number]>('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  // debounce the search box (300 ms) so we do not call the API on every key press
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isPending, isError, error, refetch, isFetching } = useTickets({ status, priority, q, page, limit: 10 });

  return (
    <>
      <PageHeader title={role === 'customer' ? 'My tickets' : 'Tickets'}>
        <NewTicketDialog />
      </PageHeader>

      <form role="search" aria-label="Filter tickets" className="mb-4 grid gap-3 sm:grid-cols-4" onSubmit={(e) => e.preventDefault()}>
        <div className="sm:col-span-2">
          <label htmlFor="search" className="mb-1 block text-sm font-medium">Search</label>
          <input
            id="search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or description"
            className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted"
          />
        </div>
        <div>
          <label htmlFor="f-status" className="mb-1 block text-sm font-medium">Status</label>
          <Select id="f-status" value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
        </div>
        <div>
          <label htmlFor="f-priority" className="mb-1 block text-sm font-medium">Priority</label>
          <Select id="f-priority" value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }}>
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
          </Select>
        </div>
      </form>

      {isError && (
        <div className="space-y-2">
          <FormError message={error instanceof Error ? error.message : 'Could not load tickets'} />
          <Button variant="secondary" onClick={() => refetch()}>Try again</Button>
        </div>
      )}

      {isPending && (
        <div className="space-y-2" aria-busy="true" aria-label="Loading tickets">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      )}

      {data && (
        <div className={isFetching ? 'opacity-70 transition' : 'transition'} aria-live="polite">
          <TicketTable tickets={data.data} role={role} />
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted" data-testid="ticket-count">
              {data.meta.total} ticket{data.meta.total === 1 ? '' : 's'} · page {data.meta.page} of {Math.max(1, data.meta.totalPages)}
            </span>
            <div className="flex gap-2">
              <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button variant="secondary" disabled={page >= data.meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
