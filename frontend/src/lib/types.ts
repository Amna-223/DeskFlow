export const STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export const PRIORITIES = ['low', 'medium', 'high'] as const;
export const ROLES = ['admin', 'agent', 'customer'] as const;

export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Role = (typeof ROLES)[number];

export interface UserRef {
  id: string;
  name: string;
  email: string;
  role?: Role;
}

export interface User extends UserRef {
  role: Role;
  tenantId: string;
  isActive: boolean;
  createdAt?: string;
}

export interface Ticket {
  id: string;
  number: number;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  tenantId: string;
  createdBy: UserRef;
  assignee: UserRef | null;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  ticketId: string;
  body: string;
  author: UserRef;
  createdAt: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export interface Stats {
  byStatus: Record<Status, number>;
  total: number;
}

export interface Plan {
  id: string;
  name: string;
  priceMonthly: number;
  currency: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}

export interface Session {
  user: Pick<User, 'id' | 'name' | 'email' | 'role' | 'tenantId'>;
}

// Status workflow of the backend: open -> in_progress -> resolved -> closed
export const NEXT_STATUS: Record<Status, Status[]> = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: ['closed'],
  closed: [],
};

export const STATUS_LABEL: Record<Status, string> = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const isStaff = (role: Role | undefined) => role === 'admin' || role === 'agent';
