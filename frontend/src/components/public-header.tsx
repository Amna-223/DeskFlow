import Link from 'next/link';
import { ThemeToggle } from './theme-toggle';

// Header of the public pages. It does not read cookies, so the pages that use it can stay static (SSG/ISR).
export function PublicHeader() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-bold text-primary">
          DeskFlow
        </Link>
        <nav aria-label="Main" className="flex items-center gap-2 text-sm font-medium">
          <Link href="/pricing" className="rounded-md px-3 py-1.5 hover:bg-muted-bg">Pricing</Link>
          <Link href="/login" className="rounded-md px-3 py-1.5 hover:bg-muted-bg">Log in</Link>
          <Link href="/register" className="rounded-md bg-primary px-3 py-1.5 text-primary-fg hover:bg-primary-hover">Get started</Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-16 border-t border-border py-6 text-center text-sm text-muted">
      DeskFlow · AWT CSC337 Lab Assignment 4
    </footer>
  );
}
