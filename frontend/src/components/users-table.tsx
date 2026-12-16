'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { qk } from '@/lib/query-keys';
import { ROLES, type Paginated, type Role, type User } from '@/lib/types';
import { FormError, Select } from './ui';

export function UsersTable({ initialUsers, currentUserId }: { initialUsers: Paginated<User>; currentUserId: string }) {
  const qc = useQueryClient();
  const { data = initialUsers } = useQuery({ queryKey: qk.users, queryFn: api.users, initialData: initialUsers });
  const [error, setError] = useState<string>();

  const change = useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) => api.updateRole(id, role),
    onSuccess: (u) => {
      setError(undefined);
      toast.success(`${u.name} is now ${u.role}`);
    },
    onError: (e) => {
      setError(e.message);
      toast.error(e.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.users }),
  });

  return (
    <div className="space-y-3">
      <FormError message={error} />
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Users of your company</caption>
          <thead className="bg-muted-bg text-xs uppercase text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Name</th>
              <th scope="col" className="px-4 py-3">Email</th>
              <th scope="col" className="px-4 py-3">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {data.data.map((u) => (
              <tr key={u.id} data-testid="user-row">
                <td className="px-4 py-3 font-medium">{u.name}{u.id === currentUserId && <span className="ml-2 text-xs text-muted">(you)</span>}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">
                  <label className="sr-only" htmlFor={`role-${u.id}`}>Role of {u.name}</label>
                  <Select
                    id={`role-${u.id}`}
                    value={u.role}
                    disabled={change.isPending}
                    className="w-40"
                    onChange={(e) => change.mutate({ id: u.id, role: e.target.value as Role })}
                  >
                    {ROLES.map((r) => <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)}</option>)}
                  </Select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
