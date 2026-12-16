import { PublicFooter, PublicHeader } from '@/components/public-header';
import { Card, LinkButton } from '@/components/ui';

// Landing page: fully static (SSG). Nothing here depends on the user or on request-time data.
const FEATURES = [
  { title: 'Multi-tenant by design', text: 'Every company has its own private space. Data of different companies never mixes.' },
  { title: 'Live updates', text: 'New tickets, status changes and comments appear for your team without refreshing the page.' },
  { title: 'Roles that fit', text: 'Admins manage people, agents solve tickets, customers see only their own requests.' },
];

export default function LandingPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4">
        <section className="py-20 text-center">
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">Support tickets your whole team can follow in real time</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
            DeskFlow helps companies receive, track and solve customer requests. Create your company in a minute and invite your team.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <LinkButton href="/register">Create your company</LinkButton>
            <LinkButton href="/pricing" variant="secondary">See pricing</LinkButton>
          </div>
        </section>
        <section aria-labelledby="features" className="grid gap-4 sm:grid-cols-3">
          <h2 id="features" className="sr-only">Features</h2>
          {FEATURES.map((f) => (
            <Card key={f.title}>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted">{f.text}</p>
            </Card>
          ))}
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
