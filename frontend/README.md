# DeskFlow frontend (Assignment 4)

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS 4 + TanStack Query 5 + zod.

```
npm install
npm run dev          # http://localhost:3001  (backend must run on http://localhost:3000)
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm test             # Jest + React Testing Library
npm run build        # production build (shows the rendering symbols)
npm run test:e2e     # Playwright (needs the backend running and seeded)
```

See the repository root `README.md` and `docs/A4-rendering-strategy.md`.

## How authentication works

1. The login form calls the **Server Action** `loginAction`. It calls the backend `POST /auth/login` and stores the tokens in **httpOnly,
   SameSite=Lax cookies** (`Secure` in production): `df_access` (JWT, 15 min), `df_refresh` (opaque, 7 days), `df_user` (name for the header).
   Tokens are never put in localStorage and cannot be read by JavaScript.
2. `src/middleware.ts` runs before protected pages and API routes. If the access cookie is missing or expired it silently calls
   `POST /auth/refresh`, stores the NEW pair of tokens (the backend rotates refresh tokens) and continues. If that fails the user goes to `/login`.
   Parallel requests share one refresh call, so token rotation never looks like token theft.
3. Pages call `requireSession()` (`src/lib/session.ts`): it checks the cookie and asks the backend `GET /auth/me`, so the role comes from the database.
   `/admin/users` calls `forbidden()` for non-admins (real HTTP 403). Hiding buttons is only cosmetic; the backend enforces roles again on every call.
4. The browser never calls the backend directly for REST. It calls `/api/proxy/*` (a Next.js route handler) which adds the `Authorization` header
   from the cookie. Writes also check the `Origin` header (CSRF defence in depth).
5. Socket.IO runs from the browser straight to the backend (a WebSocket cannot go through Vercel). `GET /api/auth/socket-token` gives the
   page the short-lived access token (never the refresh token) which is kept only in memory. When it expires the client fetches a new one and reconnects.
6. Logout is a Server Action: it revokes the refresh token in the backend and deletes the cookies.

## Folder map

```
src/app/                 pages (server components), route handlers, server actions, error/loading/not-found/forbidden files
src/components/          UI (server components by default; "use client" only where listed in docs/A4-rendering-strategy.md)
src/hooks/               TanStack Query hooks (optimistic status update)
src/lib/                 zod schemas, API client, session, cookies, types
src/middleware.ts        route protection + token refresh
src/__tests__/           Jest tests        e2e/  Playwright tests
```
