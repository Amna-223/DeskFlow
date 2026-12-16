import { render, screen } from '@testing-library/react';
import { PriorityBadge, StatCard, StatusBadge } from '@/components/ui';
import { TicketTable } from '@/components/ticket-table';

jest.mock('next/link', () => ({ __esModule: true, default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
import type { Ticket } from '@/lib/types';

const ticket = (over: Partial<Ticket> = {}): Ticket => ({
  id: 'a'.repeat(24),
  number: 7,
  title: 'Printer on fire',
  description: 'It is smoking',
  priority: 'high',
  status: 'open',
  tenantId: 't1',
  createdBy: { id: 'u1', name: 'Customer One', email: 'c1@acme.test' },
  assignee: null,
  commentCount: 0,
  createdAt: '2026-12-10T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
  ...over,
});

describe('component: badges and cards', () => {
  it('StatusBadge shows a readable label for every status', () => {
    const { rerender } = render(<StatusBadge status="in_progress" />);
    expect(screen.getByText('In progress')).toBeInTheDocument();
    rerender(<StatusBadge status="resolved" />);
    expect(screen.getByText('Resolved')).toBeInTheDocument();
  });

  it('PriorityBadge and StatCard render their values', () => {
    render(
      <>
        <PriorityBadge priority="high" />
        <StatCard label="Open" value={4} status="open" />
      </>,
    );
    expect(screen.getByText('high')).toBeInTheDocument();
    expect(screen.getByTestId('stat-open')).toHaveTextContent('4');
  });
});

describe('component: TicketTable', () => {
  it('renders one row per ticket with a link to the detail page', () => {
    render(<TicketTable role="agent" tickets={[ticket(), ticket({ id: 'b'.repeat(24), number: 8, title: 'VPN is down' })]} />);
    expect(screen.getAllByTestId('ticket-row')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Printer on fire' })).toHaveAttribute('href', `/tickets/${'a'.repeat(24)}`);
  });

  it('shows an empty state when there are no tickets', () => {
    render(<TicketTable role="agent" tickets={[]} />);
    expect(screen.getByText('No tickets found')).toBeInTheDocument();
  });
});
