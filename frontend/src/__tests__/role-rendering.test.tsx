import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Nav, navItemsFor } from '@/components/nav';
import { StatusControl } from '@/components/status-control';
import type { Ticket } from '@/lib/types';

jest.mock('next/navigation', () => ({ usePathname: () => '/dashboard' }));
jest.mock('next/link', () => ({ __esModule: true, default: ({ children, href, ...rest }: { children: React.ReactNode; href: string }) => <a href={href} {...rest}>{children}</a> }));

const ticket: Ticket = {
  id: 'a'.repeat(24), number: 3, title: 'T', description: 'D', priority: 'low', status: 'open', tenantId: 't',
  createdBy: { id: 'u', name: 'C', email: 'c@x.test' }, assignee: null, commentCount: 0, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
};

const wrap = (ui: ReactNode) => (
  <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>
);

describe('role-based rendering', () => {
  it('navigation: only admins get the Users link', () => {
    expect(navItemsFor('admin').map((i) => i.label)).toContain('Users');
    expect(navItemsFor('agent').map((i) => i.label)).not.toContain('Users');
    expect(navItemsFor('customer').map((i) => i.label)).not.toContain('Users');

    const { unmount } = render(<Nav role="admin" />);
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/admin/users');
    unmount();
    render(<Nav role="customer" />);
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My tickets' })).toBeInTheDocument();
  });

  it('status control: agents get the select, customers only see a read-only badge', () => {
    const { unmount } = render(wrap(<StatusControl ticket={ticket} role="agent" />));
    expect(screen.getByLabelText('Change status')).toBeInTheDocument();
    unmount();
    render(wrap(<StatusControl ticket={ticket} role="customer" />));
    expect(screen.queryByLabelText('Change status')).not.toBeInTheDocument();
    expect(screen.getByTestId('status-readonly')).toBeInTheDocument();
  });
});
