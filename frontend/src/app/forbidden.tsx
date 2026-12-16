import Link from 'next/link';

// Rendered with HTTP status 403 whenever forbidden() is called (see /admin/users).
export default function Forbidden() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center" data-testid="forbidden-page">
      <p className="text-5xl font-extrabold">403</p>
      <h1 className="mt-3 text-xl font-bold">Access denied</h1>
      <p className="mt-2 text-sm text-muted">Your role does not allow you to open this page.</p>
      <Link href="/dashboard" className="mt-6 inline-block rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-fg">Back to dashboard</Link>
    </main>
  );
}
