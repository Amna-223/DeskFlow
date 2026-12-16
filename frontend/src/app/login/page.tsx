import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/auth-forms';
import { PublicHeader } from '@/components/public-header';
import { Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Log in' };

// Static page; the interactive form is a client component (it reads ?from= and ?expired= in the browser).
export default function LoginPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-md px-4 py-14">
        <Card>
          <h1 className="mb-5 text-2xl font-bold">Log in</h1>
          <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
            <LoginForm />
          </Suspense>
        </Card>
      </main>
    </>
  );
}
