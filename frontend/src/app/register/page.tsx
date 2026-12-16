import type { Metadata } from 'next';
import { RegisterForm } from '@/components/auth-forms';
import { PublicHeader } from '@/components/public-header';
import { Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Create your company' };

export default function RegisterPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-md px-4 py-14">
        <Card>
          <h1 className="mb-1 text-2xl font-bold">Create your company</h1>
          <p className="mb-5 text-sm text-muted">You become the admin of your company and can invite agents and customers later.</p>
          <RegisterForm />
        </Card>
      </main>
    </>
  );
}
