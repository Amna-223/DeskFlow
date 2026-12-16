'use client';

import Link from 'next/link';
import { Button } from '@/components/ui';

export default function TicketError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md rounded-xl border border-danger bg-danger-bg p-6 text-center">
      <h1 className="text-lg font-bold text-danger">Could not load this ticket</h1>
      <p className="mt-2 text-sm text-danger">{error.message}</p>
      <div className="mt-4 flex justify-center gap-2">
        <Button onClick={reset}>Try again</Button>
        <Link href="/tickets" className="rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold">Back to tickets</Link>
      </div>
    </div>
  );
}
