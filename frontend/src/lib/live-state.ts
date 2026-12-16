// Remembers the tickets this browser changed itself a moment ago, so the live-update toast is only
// shown for changes made by OTHER people.
const recent = new Map<string, number>();

export function markLocalChange(ticketId: string) {
  recent.set(ticketId, Date.now());
}

export function isLocalChange(ticketId: string, windowMs = 4000): boolean {
  const t = recent.get(ticketId);
  return t !== undefined && Date.now() - t < windowMs;
}
