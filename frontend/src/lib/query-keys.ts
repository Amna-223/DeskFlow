export const qk = {
  tickets: ['tickets'] as const,
  ticketList: (filters: unknown) => ['tickets', 'list', filters] as const,
  ticket: (id: string) => ['ticket', id] as const,
  comments: (id: string) => ['comments', id] as const,
  stats: ['stats'] as const,
  users: ['users'] as const,
};
