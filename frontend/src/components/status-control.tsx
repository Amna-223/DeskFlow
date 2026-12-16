'use client';

import { useState } from 'react';
import { useUpdateStatus } from '@/hooks/use-tickets';
import { STATUSES, STATUS_LABEL, isStaff, type Role, type Status, type Ticket } from '@/lib/types';
import { StatusBadge } from './ui';

// Role-based rendering: only admins and agents get the control. Customers just see the badge.
// (The API refuses a customer's status change with 403 anyway.)
export function StatusControl({ ticket, role }: { ticket: Ticket; role: Role }) {
  const mutation = useUpdateStatus(ticket.id);
  const [error, setError] = useState<string>();

  if (!isStaff(role)) {
    return (
      <div className="flex items-center gap-2" data-testid="status-readonly">
        <span className="text-sm text-muted">Status</span>
        <StatusBadge status={ticket.status} />
      </div>
    );
  }

  function change(next: Status) {
    if (next === ticket.status) return;
    setError(undefined);
    mutation.mutate(next, { onError: (e) => setError(e.message) });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <label htmlFor="status-select" className="text-sm font-medium">Change status</label>
        <select
          id="status-select"
          value={ticket.status}
          onChange={(e) => change(e.target.value as Status)}
          aria-describedby={error ? 'status-error' : undefined}
          aria-invalid={Boolean(error)}
          className="rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </select>
        <StatusBadge status={ticket.status} />
        {mutation.isPending && <span className="text-xs text-muted">Saving…</span>}
      </div>
      {error && (
        <p id="status-error" role="alert" data-testid="status-error" className="rounded-md border border-danger bg-danger-bg px-3 py-2 text-sm text-danger">
          {error} The ticket was set back to “{STATUS_LABEL[ticket.status]}”.
        </p>
      )}
    </div>
  );
}
