# Rendering strategy per page (Assignment 4)

| Page | Strategy | `npm run build` symbol | One-sentence justification |
|---|---|---|---|
| `/` | SSG | `○` Static | The landing text is identical for every visitor, so it is generated once at build time and served from the CDN. |
| `/pricing` | ISR (120 s) | `○` Static, `Revalidate 2m` | The plans come from `GET /plans` and change rarely, so the page is static but is regenerated in the background at most every 120 seconds. |
| `/login` | SSG (client form) | `○` Static | The page contains no user data; only the form needs JavaScript, so it is a static shell with a client component. |
| `/register` | SSG (client form) | `○` Static | Same as login. |
| `/dashboard` | SSR | `ƒ` Dynamic | It shows per-user statistics and recent tickets behind a login, so it must be rendered on the server for every request. |
| `/tickets` | Dynamic server shell + client-side fetching | `ƒ` Dynamic | The server checks the session (cookies), then TanStack Query loads the list in the browser so filters, search and pagination do not reload the page. |
| `/tickets/[id]` | SSR + client updates | `ƒ` Dynamic | The first HTML is rendered per user on the server (also decides 404 and 403), then live updates and the optimistic status change run in the browser. |
| `/admin/users` | SSR | `ƒ` Dynamic | The role is verified on the server on every request and a non-admin receives an HTTP 403 page. |
| `/api/proxy/[...path]`, `/api/auth/socket-token` | Route handlers | `ƒ` Dynamic | They read the httpOnly cookie, so they cannot be static. |
| `Middleware` | - | `ƒ` | Route protection and silent token refresh before the page renders. |

## `npm run build` output (Next.js 15.5.29)

```
Route (app)                                 Size  First Load JS  Revalidate  Expire
┌ ○ /                                      642 B         107 kB
├ ○ /_not-found                            132 B         103 kB
├ ƒ /admin/users                         3.07 kB         125 kB
├ ƒ /api/auth/socket-token                 132 B         103 kB
├ ƒ /api/proxy/[...path]                   132 B         103 kB
├ ƒ /dashboard                             161 B         106 kB
├ ○ /login                                3.4 kB         122 kB
├ ○ /pricing                               641 B         107 kB          2m      1y
├ ○ /register                             3.4 kB         122 kB
├ ƒ /tickets                             5.41 kB         144 kB
└ ƒ /tickets/[id]                        4.42 kB         130 kB
+ First Load JS shared by all             103 kB

ƒ Middleware                             34.9 kB

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

Note: Next.js prints `○` for every page that is built at build time. The landing page is "SSG"; `/pricing` is the same symbol with
the `Revalidate 2m` column, which is how ISR is shown. The `●` symbol is only used for pages with `generateStaticParams`.

## Client boundaries (every `"use client"` file and why)

| File | Why it must run in the browser |
|---|---|
| `components/providers.tsx` | Creates the TanStack `QueryClient` and the toast container (React context). |
| `components/theme-toggle.tsx` | Reads/writes the theme (`localStorage` holds only "dark"/"light") and listens to clicks. |
| `components/nav.tsx` | `usePathname` for the active link and the mobile menu toggle state. |
| `components/live-updates.tsx` | Opens the Socket.IO connection, updates the query cache, shows toasts. |
| `components/auth-forms.tsx` | Form state, zod validation while submitting, pending state, calls the server actions. |
| `components/new-ticket-dialog.tsx` | `<dialog>` control and form state; the creation itself is a Server Action. |
| `components/tickets-view.tsx` | Filters, search and pagination state with TanStack Query. |
| `components/ticket-detail.tsx` | Live cache data, comment form. |
| `components/status-control.tsx` | Optimistic mutation with rollback. |
| `components/users-table.tsx` | Role change mutation. |
| `hooks/use-tickets.ts` | TanStack Query hooks (only usable in client components). |
| `app/(app)/error.tsx`, `app/(app)/tickets/[id]/error.tsx` | Next.js requires error boundaries to be client components. |

Everything else (all pages, layouts, `AppShell`, `TicketTable`, `PlanCard`, public header) is a server component.
Server Actions (`'use server'`): `app/actions/auth.ts` (login, register, logout) and `app/(app)/tickets/actions.ts` (create ticket).
