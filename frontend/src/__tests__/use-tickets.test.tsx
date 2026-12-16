import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useTickets, useUpdateStatus } from '@/hooks/use-tickets';
import { qk } from '@/lib/query-keys';
import type { Ticket } from '@/lib/types';

const mkTicket = (over: Partial<Ticket> = {}): Ticket => ({
  id: 'a'.repeat(24), number: 1, title: 'Printer on fire', description: 'smoke', priority: 'high', status: 'open', tenantId: 't',
  createdBy: { id: 'u', name: 'C', email: 'c@x.test' }, assignee: null, commentCount: 0, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', ...over,
});

function wrapperWith(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}
const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

const jsonResponse = (status: number, body: unknown) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) } as Response);

describe('data hook: useTickets (mocked API)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('loads tickets through the proxy with filters in the query string', async () => {
    const spy = jest.spyOn(global, 'fetch').mockImplementation(() =>
      jsonResponse(200, { data: [mkTicket()], meta: { page: 1, limit: 10, total: 1, totalPages: 1 } }),
    );
    const { result } = renderHook(() => useTickets({ status: 'open', priority: 'high', q: 'printer', page: 2 }), { wrapper: wrapperWith(newClient()) });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data[0].title).toBe('Printer on fire');
    const url = String(spy.mock.calls[0][0]);
    expect(url).toContain('/api/proxy/tickets?');
    expect(url).toContain('status=open');
    expect(url).toContain('priority=high');
    expect(url).toContain('q=printer');
    expect(url).toContain('page=2');
  });

  it('exposes the API error (consistent error format) when the request fails', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() =>
      jsonResponse(500, { error: { code: 'INTERNAL', message: 'Boom', correlationId: 'c1' } }),
    );
    const { result } = renderHook(() => useTickets({}), { wrapper: wrapperWith(newClient()) });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('Boom');
  });
});

describe('optimistic update: useUpdateStatus', () => {
  afterEach(() => jest.restoreAllMocks());

  it('shows the new status immediately and ROLLS BACK when the API answers 409', async () => {
    const client = newClient();
    const original = mkTicket();
    client.setQueryData(qk.ticket(original.id), original);

    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    jest.spyOn(global, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('/api/proxy/tickets/') && !String(input).includes('comments')) {
        await gate; // hold the PATCH so we can look at the optimistic state
        return jsonResponse(409, { error: { code: 'INVALID_STATUS_TRANSITION', message: 'Invalid status transition open -> closed', correlationId: 'x' } });
      }
      return jsonResponse(200, original);
    });

    const { result } = renderHook(() => useUpdateStatus(original.id), { wrapper: wrapperWith(client) });
    act(() => result.current.mutate('closed'));
    await waitFor(() => expect(client.getQueryData<Ticket>(qk.ticket(original.id))?.status).toBe('closed')); // optimistic
    release();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toContain('Invalid status transition');
    expect(client.getQueryData<Ticket>(qk.ticket(original.id))?.status).toBe('open'); // rolled back
  });
});
