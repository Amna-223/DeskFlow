'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { isStaff, type Role } from '@/lib/types';

// A client component only because of usePathname (active link) and the mobile menu toggle.
export interface NavItem {
  href: string;
  label: string;
}

// Menus change with the role. (The pages and the API enforce it again: hiding links is NOT security.)
export function navItemsFor(role: Role): NavItem[] {
  const items: NavItem[] = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/tickets', label: role === 'customer' ? 'My tickets' : 'Tickets' },
  ];
  if (role === 'admin') items.push({ href: '/admin/users', label: 'Users' });
  return items;
}

export function Nav({ role }: { role: Role }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = navItemsFor(role);
  return (
    <nav aria-label="Main" className="flex items-center gap-2">
      <button
        type="button"
        className="rounded-md border border-border px-3 py-1.5 text-sm md:hidden"
        aria-expanded={open}
        aria-controls="main-menu"
        onClick={() => setOpen((o) => !o)}
      >
        Menu
      </button>
      <ul
        id="main-menu"
        className={`${open ? 'absolute left-0 right-0 top-14 flex flex-col border-b border-border bg-card p-3 shadow' : 'hidden'} gap-1 md:static md:flex md:flex-row md:border-0 md:bg-transparent md:p-0 md:shadow-none`}
      >
        {items.map((i) => {
          const active = pathname === i.href || pathname.startsWith(i.href + '/');
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setOpen(false)}
                className={`block rounded-md px-3 py-1.5 text-sm font-medium ${active ? 'bg-muted-bg' : 'hover:bg-muted-bg'}`}
              >
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
      {isStaff(role) && <span className="sr-only">Staff account</span>}
    </nav>
  );
}
