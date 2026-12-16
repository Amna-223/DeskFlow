'use client';

import { useState, type FormEvent } from 'react';
import { useAddComment, useComments, useTicket } from '@/hooks/use-tickets';
import { formatDate } from '@/lib/format';
import { commentSchema } from '@/lib/schemas';
import type { Comment, Paginated, Role, Ticket } from '@/lib/types';
import { StatusControl } from './status-control';
import { Button, Card, Field, FormError, PriorityBadge, StatusBadge, Textarea } from './ui';

// Client component: needs live cache updates (sockets), the optimistic mutation and the comment form.
// The first data comes from the server component (initialData) so the page is complete on first paint.
export function TicketDetail({
  initialTicket,
  initialComments,
  role,
}: {
  initialTicket: Ticket;
  initialComments: Paginated<Comment>;
  role: Role;
}) {
  const { data: ticket = initialTicket } = useTicket(initialTicket.id, initialTicket);
  const { data: comments = initialComments } = useComments(initialTicket.id, initialComments);
  const add = useAddComment(initialTicket.id);
  const [fieldError, setFieldError] = useState<string>();
  const [serverError, setServerError] = useState<string>();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = commentSchema.safeParse({ body: new FormData(form).get('body') });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0].message);
      return;
    }
    setFieldError(undefined);
    setServerError(undefined);
    add.mutate(parsed.data.body, {
      onSuccess: () => form.reset(),
      onError: (err) => setServerError(err.message),
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted">Ticket #{ticket.number}</p>
        <h1 className="text-2xl font-bold" data-testid="ticket-title">{ticket.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span data-testid="ticket-status"><StatusBadge status={ticket.status} /></span>
          <PriorityBadge priority={ticket.priority} />
          <span className="text-sm text-muted">
            Opened by {ticket.createdBy?.name} · {formatDate(ticket.createdAt)}
          </span>
        </div>
      </div>

      <Card>
        <h2 className="mb-2 font-semibold">Description</h2>
        <p className="whitespace-pre-wrap text-sm">{ticket.description}</p>
      </Card>

      <Card>
        <StatusControl ticket={ticket} role={role} />
      </Card>

      <section aria-labelledby="comments-title" className="space-y-3">
        <h2 id="comments-title" className="text-lg font-semibold">Comments ({comments.meta.total})</h2>
        {comments.data.length === 0 && <p className="text-sm text-muted">No comments yet.</p>}
        <ul className="space-y-3">
          {comments.data.map((c) => (
            <li key={c.id}>
              <Card className="p-4">
                <p className="text-sm font-semibold">
                  {c.author?.name} <span className="font-normal capitalize text-muted">({c.author?.role})</span>
                  <span className="ml-2 text-xs font-normal text-muted">{formatDate(c.createdAt)}</span>
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{c.body}</p>
              </Card>
            </li>
          ))}
        </ul>

        <form onSubmit={onSubmit} noValidate className="space-y-3" aria-label="Add a comment">
          <FormError message={serverError} />
          <Field id="comment" label="Add a comment" error={fieldError}>
            {(a) => <Textarea {...a} name="body" rows={3} disabled={ticket.status === 'closed'} />}
          </Field>
          {ticket.status === 'closed' && <p className="text-sm text-muted">This ticket is closed. Comments are disabled.</p>}
          <Button type="submit" disabled={add.isPending || ticket.status === 'closed'}>
            {add.isPending ? 'Sending…' : 'Add comment'}
          </Button>
        </form>
      </section>
    </div>
  );
}
