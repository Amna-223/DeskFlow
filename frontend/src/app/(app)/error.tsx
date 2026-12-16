'use client';

import { Button } from '@/components/ui';

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md rounded-xl border border-danger bg-danger-bg p-6 text-center">
      <h1 className="text-lg font-bold text-danger">Something went wrong</h1>
      <p className="mt-2 text-sm text-danger">{error.message || 'Unexpected error'}</p>
      <Button className="mt-4" onClick={reset}>Try again</Button>
    </div>
  );
}
