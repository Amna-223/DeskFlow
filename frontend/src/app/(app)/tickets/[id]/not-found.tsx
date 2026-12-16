import Link from 'next/link';

export default function TicketNotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center" data-testid="ticket-not-found">
      <p className="text-5xl font-extrabold">404</p>
      <h1 className="mt-3 text-xl font-bold">Ticket not found</h1>
      <p className="mt-2 text-sm text-muted">It does not exist, or you are not allowed to see it.</p>
      <Link href="/tickets" className="mt-6 inline-block rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-fg">Back to tickets</Link>
    </div>
  );
}
