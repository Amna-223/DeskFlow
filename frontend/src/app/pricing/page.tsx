import type { Metadata } from 'next';
import { PlanCard } from '@/components/plan-card';
import { PublicFooter, PublicHeader } from '@/components/public-header';
import { API_BASE } from '@/lib/env';
import { FALLBACK_PLANS } from '@/lib/plans';
import type { Plan } from '@/lib/types';

export const metadata: Metadata = { title: 'Pricing' };

// ISR: the page is built once and then regenerated in the background at most every 120 seconds.
export const revalidate = 120;

async function getPlans(): Promise<Plan[]> {
  try {
    // 10 s limit: a sleeping free-tier backend must not make the build wait forever.
    const res = await fetch(`${API_BASE}/plans`, { next: { revalidate: 120 }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`GET /plans returned ${res.status}`);
    return ((await res.json()) as { data: Plan[] }).data;
  } catch (err) {
    // During "next build" the backend may not be running: use the built-in copy so the build still works.
    // At run time we throw, so Next.js keeps serving the last good page instead of a wrong one.
    if (process.env.NEXT_PHASE === 'phase-production-build') return FALLBACK_PLANS;
    throw err;
  }
}

export default async function PricingPage() {
  const plans = await getPlans();
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <h1 className="text-center text-4xl font-extrabold">Simple pricing</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-muted">Start free. Upgrade when your team grows.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {plans.map((p) => <PlanCard key={p.id} plan={p} />)}
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
