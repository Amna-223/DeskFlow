import type { Metadata } from 'next';
import { forbidden, redirect } from 'next/navigation';
import { PageHeader } from '@/components/ui';
import { UsersTable } from '@/components/users-table';
import { backendJson } from '@/lib/backend';
import { ApiError } from '@/lib/errors';
import { requireSession } from '@/lib/session';
import type { Paginated, User } from '@/lib/types';

export const metadata: Metadata = { title: 'Users' };

export default async function AdminUsersPage() {
  const { user } = await requireSession();
  // Real authorization on the server: only admins pass. Everybody else gets the 403 page (HTTP 403).
  if (user.role !== 'admin') forbidden();

  let users: Paginated<User>;
  try {
    users = await backendJson<Paginated<User>>('/users?limit=100');
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) redirect('/login?expired=1');
    if (err instanceof ApiError && err.status === 403) forbidden();
    throw err;
  }
  return (
    <>
      <PageHeader title="Users" />
      <p className="mb-4 text-sm text-muted">Change the role of the people in your company. The last admin cannot be demoted.</p>
      <UsersTable initialUsers={users} currentUserId={user.id} />
    </>
  );
}
