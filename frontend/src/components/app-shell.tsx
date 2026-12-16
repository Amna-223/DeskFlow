import Link from 'next/link';
import type { ReactNode } from 'react';
import { logoutAction } from '@/app/actions/auth';
import type { Session } from '@/lib/types';
import { Nav } from './nav';
import { ThemeToggle } from './theme-toggle';
import { LiveUpdates } from './live-updates';
import { Button } from './ui';

// Server component: the shell (header + layout) is rendered on the server.
export function AppShell({ session, children }: { session: Session; children: ReactNode }) {
  const { user } = session;
  return (
    <div className="min-h-screen">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-card focus:p-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-lg font-bold text-primary">
              DeskFlow
            </Link>
            <Nav role={user.role} />
          </div>
          <div className="flex items-center gap-2">
            <LiveUpdates userId={user.id} />
            <span className="hidden text-sm text-muted sm:inline" data-testid="user-badge">
              {user.name} · <span className="capitalize">{user.role}</span>
            </span>
            <ThemeToggle />
            <form action={logoutAction}>
              <Button type="submit" variant="secondary" className="px-3 py-1.5">
                Log out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main id="content" className="mx-auto max-w-6xl px-4 py-8">
        {children}
      </main>
    </div>
  );
}
