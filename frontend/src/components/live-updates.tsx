'use client';

import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { isLocalChange } from '@/lib/live-state';
import { qk } from '@/lib/query-keys';
import type { Comment, Ticket } from '@/lib/types';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:3000';

type Conn = 'connecting' | 'live' | 'offline';

// Live updates: one Socket.IO connection per browser tab. The backend only sends events of the
// SAME tenant (and, for a customer, only about his own tickets). Every event updates the TanStack
// Query cache, so the list and the detail page change without a page refresh.
// Client boundary reason: sockets, effects and the query cache only exist in the browser.
export function LiveUpdates({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const [conn, setConn] = useState<Conn>('connecting');

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let socket: Socket | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let attempt = 0;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;

    // The dashboard is rendered on the server (SSR): ask Next.js to re-render it.
    const refreshServerPage = () => {
      if (!pathRef.current.startsWith('/dashboard')) return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => router.refresh(), 300);
    };

    const scheduleReconnect = () => {
      if (stopped) return;
      setConn('offline');
      attempt += 1;
      timer = setTimeout(connect, Math.min(1000 * 2 ** Math.min(attempt, 4), 15_000));
    };

    async function connect() {
      if (stopped) return;
      setConn('connecting');
      let token: string | undefined;
      try {
        const res = await fetch('/api/auth/socket-token', { cache: 'no-store' });
        if (res.status === 401) {
          window.location.assign('/login?expired=1');
          return;
        }
        token = ((await res.json()) as { token?: string }).token;
      } catch {
        return scheduleReconnect();
      }
      if (!token || stopped) return;

      socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket', 'polling'], reconnection: false });
      socket.on('connect', () => {
        attempt = 0;
        setConn('live');
      });
      // token expired / server restarted / network drop: fetch a FRESH token (the middleware refreshes the cookie) and reconnect
      socket.on('auth:expired', () => socket?.disconnect());
      socket.on('disconnect', scheduleReconnect);
      socket.on('connect_error', () => {
        socket?.close();
        scheduleReconnect();
      });

      socket.on('ticket:created', ({ ticket }: { ticket: Ticket }) => {
        qc.invalidateQueries({ queryKey: qk.tickets });
        qc.invalidateQueries({ queryKey: qk.stats });
        if (ticket.createdBy?.id !== userId) toast.info(`New ticket #${ticket.number}: ${ticket.title}`);
        refreshServerPage();
      });
      socket.on('ticket:updated', ({ ticket, changes }: { ticket: Ticket; changes?: { status?: { to: string } } }) => {
        qc.setQueryData(qk.ticket(ticket.id), ticket);
        qc.invalidateQueries({ queryKey: qk.tickets });
        qc.invalidateQueries({ queryKey: qk.stats });
        if (changes?.status && !isLocalChange(ticket.id)) {
          toast.info(`Ticket #${ticket.number} is now ${changes.status.to.replace('_', ' ')}`);
        }
        refreshServerPage();
      });
      socket.on('ticket:deleted', ({ ticketId }: { ticketId: string }) => {
        qc.removeQueries({ queryKey: qk.ticket(ticketId) });
        qc.invalidateQueries({ queryKey: qk.tickets });
        qc.invalidateQueries({ queryKey: qk.stats });
        refreshServerPage();
      });
      socket.on('comment:added', ({ ticketId, comment }: { ticketId: string; comment: Comment }) => {
        qc.invalidateQueries({ queryKey: qk.comments(ticketId) });
        qc.invalidateQueries({ queryKey: qk.ticket(ticketId) });
        qc.invalidateQueries({ queryKey: qk.tickets });
        if (comment.author?.id !== userId && !isLocalChange(ticketId)) toast.info(`${comment.author?.name ?? 'Someone'} commented on a ticket`);
      });
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearTimeout(refreshTimer);
      socket?.close();
    };
  }, [qc, router, userId]);

  const label = conn === 'live' ? 'Live' : conn === 'connecting' ? 'Connecting' : 'Offline';
  const color = conn === 'live' ? 'bg-emerald-500' : conn === 'connecting' ? 'bg-amber-500' : 'bg-red-500';
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted" role="status" data-testid="live-indicator" data-state={conn}>
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${color}`} />
      {label}
    </span>
  );
}
