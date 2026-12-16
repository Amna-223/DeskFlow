import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { requireSession } from '@/lib/session';

// Shared application shell for every protected page. Checked on the server on every request.
export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();
  return <AppShell session={session}>{children}</AppShell>;
}
