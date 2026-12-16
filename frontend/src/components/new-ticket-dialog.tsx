'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, useTransition, type FormEvent } from 'react';
import { toast } from 'sonner';
import { createTicketAction } from '@/app/(app)/tickets/actions';
import { fieldErrors, ticketSchema } from '@/lib/schemas';
import { qk } from '@/lib/query-keys';
import { PRIORITIES } from '@/lib/types';
import { Button, Field, FormError, Input, Select, Textarea } from './ui';

// The form is a client component; the actual creation is a SERVER ACTION (createTicketAction).
export function NewTicketDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const qc = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string>();
  const [pending, start] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = ticketSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setServerError(undefined);
    start(async () => {
      const result = await createTicketAction(parsed.data);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setServerError(result.message);
        return;
      }
      toast.success(`Ticket #${result.ticket.number} created`);
      qc.invalidateQueries({ queryKey: qk.tickets });
      qc.invalidateQueries({ queryKey: qk.stats });
      form.reset();
      dialog.current?.close();
    });
  }

  return (
    <>
      <Button type="button" onClick={() => dialog.current?.showModal()}>
        New ticket
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="new-ticket-title"
        className="m-auto w-full max-w-lg rounded-xl border border-border bg-card p-6 text-foreground backdrop:bg-black/50"
      >
        <h2 id="new-ticket-title" className="mb-4 text-lg font-bold">
          New ticket
        </h2>
        <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="New ticket">
          <FormError message={serverError} />
          <Field id="title" label="Title" error={errors.title}>
            {(a) => <Input {...a} name="title" maxLength={200} />}
          </Field>
          <Field id="description" label="Description" error={errors.description}>
            {(a) => <Textarea {...a} name="description" rows={5} />}
          </Field>
          <Field id="priority" label="Priority" error={errors.priority}>
            {(a) => (
              <Select {...a} name="priority" defaultValue="medium">
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p[0].toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => dialog.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Creating…' : 'Create ticket'}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
