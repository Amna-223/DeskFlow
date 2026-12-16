'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type TicketFilters } from '@/lib/api-client';
import { markLocalChange } from '@/lib/live-state';
import { qk } from '@/lib/query-keys';
import type { Comment, Paginated, Status, Ticket } from '@/lib/types';

// Data hook for the ticket list (client-side fetching with TanStack Query).
export function useTickets(filters: TicketFilters) {
  return useQuery({
    queryKey: qk.ticketList(filters),
    queryFn: () => api.tickets(filters),
    placeholderData: keepPreviousData, // keep the old page visible while the next one loads
  });
}

export function useTicket(id: string, initialData?: Ticket) {
  return useQuery({ queryKey: qk.ticket(id), queryFn: () => api.ticket(id), initialData });
}

export function useComments(id: string, initialData?: Paginated<Comment>) {
  return useQuery({ queryKey: qk.comments(id), queryFn: () => api.comments(id), initialData });
}

export function useAddComment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api.addComment(id, body),
    onSuccess: () => {
      markLocalChange(id);
      qc.invalidateQueries({ queryKey: qk.comments(id) });
      qc.invalidateQueries({ queryKey: qk.ticket(id) });
      qc.invalidateQueries({ queryKey: qk.tickets });
    },
  });
}

// OPTIMISTIC UPDATE: the new status is shown immediately; if the API rejects it (for example
// 409 invalid transition) onError puts the previous ticket back = rollback.
export function useUpdateStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: Status) => api.updateStatus(id, status),
    onMutate: async (status) => {
      await qc.cancelQueries({ queryKey: qk.ticket(id) }); // stop in-flight refetches overwriting our guess
      const previous = qc.getQueryData<Ticket>(qk.ticket(id));
      if (previous) qc.setQueryData<Ticket>(qk.ticket(id), { ...previous, status });
      markLocalChange(id);
      return { previous };
    },
    onError: (_err, _status, ctx) => {
      if (ctx?.previous) qc.setQueryData(qk.ticket(id), ctx.previous); // rollback
    },
    onSuccess: (ticket) => qc.setQueryData(qk.ticket(id), ticket),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.ticket(id) });
      qc.invalidateQueries({ queryKey: qk.tickets });
      qc.invalidateQueries({ queryKey: qk.stats });
    },
  });
}
