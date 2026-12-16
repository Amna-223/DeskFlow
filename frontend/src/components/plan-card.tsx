import Link from 'next/link';
import { money } from '@/lib/format';
import type { Plan } from '@/lib/types';

export function PlanCard({ plan }: { plan: Plan }) {
  return (
    <article
      className={`flex flex-col rounded-2xl border bg-card p-6 shadow-sm ${plan.highlighted ? 'border-primary ring-2 ring-primary' : 'border-border'}`}
      aria-labelledby={`plan-${plan.id}`}
    >
      <h2 id={`plan-${plan.id}`} className="text-xl font-bold">{plan.name}</h2>
      <p className="mt-1 text-sm text-muted">{plan.description}</p>
      <p className="mt-4 text-4xl font-extrabold">
        {money(plan.priceMonthly, plan.currency)}
        {plan.priceMonthly > 0 && <span className="text-base font-medium text-muted"> / month</span>}
      </p>
      <ul className="mt-5 flex-1 space-y-2 text-sm">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2"><span aria-hidden="true" className="text-primary">✓</span>{f}</li>
        ))}
      </ul>
      <Link href="/register" className="mt-6 rounded-md bg-primary px-4 py-2 text-center text-sm font-semibold text-primary-fg hover:bg-primary-hover">
        Choose {plan.name}
      </Link>
    </article>
  );
}
