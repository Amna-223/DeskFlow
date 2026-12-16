import type { Plan } from './types';

// Used ONLY when the backend cannot be reached while `next build` pre-renders /pricing.
// (At run time the page keeps its last good version instead.)
export const FALLBACK_PLANS: Plan[] = [
  { id: 'free', name: 'Free', priceMonthly: 0, currency: 'USD', description: 'For small teams that are getting started.', features: ['Up to 3 agents', '100 tickets per month', 'Email notifications'] },
  { id: 'pro', name: 'Pro', priceMonthly: 29, currency: 'USD', description: 'For growing support teams.', features: ['Up to 20 agents', 'Unlimited tickets', 'Live updates', 'Audit log'], highlighted: true },
  { id: 'enterprise', name: 'Enterprise', priceMonthly: 99, currency: 'USD', description: 'For large companies with strict needs.', features: ['Unlimited agents', 'Dedicated support', 'SLA 99.9%'] },
];
