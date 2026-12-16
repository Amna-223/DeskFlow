# DeskFlow - Multi-Tenant Support-Ticket SaaS (full stack)

| Part | Folder | Technology |
|---|---|---|
| **Backend** (Assignment 3, reused) | `src/`, `workers/` | Node 22, Express 5, MongoDB, Redis, Kafka, Socket.IO |
| **Frontend** (Assignment 4, new) | `frontend/` | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query 5, zod |

One monorepo: the Assignment 4 frontend sits on top of the Assignment 3 backend. Added to the backend for A4:
`GET /api/v1/plans` (public), `POST /api/v1/auth/register` (alias of `/tenants/register`), `PATCH /api/v1/users/:id/role` (admin),
and ticket search `q` now matches title **and** description.

- Deployed frontend (Vercel): **<paste your Vercel URL here>**
- Deployed backend: **<paste your backend URL here>**   (or use Docker Compose below)
- Backend repository link and frontend repository link: this one repository (monorepo).

## Start the whole project in 5 commands

Requirements: Node.js 20+ and Docker Desktop (running). Works in PowerShell and bash.

```
git clone https://github.com/Amna-223/DeskFlow.git
cd DeskFlow
docker compose -f docker-compose.full.yml up -d --build --wait
docker compose -f docker-compose.full.yml run --rm api node scripts/seed.js
cd frontend; npm install; npm run dev
```

Open **http://localhost:3001** (frontend). The backend API is on http://localhost:3000.
Log in with `customer1@acme.test`, `agent1@acme.test` or `admin@acme.test`, password `Password123!`.

Stop everything: `docker compose -f docker-compose.full.yml down` (add `-v` to also delete the data).

> `docker-compose.full.yml` starts MongoDB, Redis, Kafka, the API and both consumers with ONE command.
> The older `docker-compose.yml` (infrastructure only, API run with `npm run start:all`) still works for backend development.
> Do not run both at the same time (same ports).

## Frontend environment variables

`frontend/.env.example` (copy to `frontend/.env.local`; the defaults already work locally):

| Variable | Used by | Meaning |
|---|---|---|
| `BACKEND_URL` | server only | Backend root WITHOUT `/api/v1`, e.g. `http://localhost:3000` |
| `NEXT_PUBLIC_SOCKET_URL` | browser | Socket.IO URL of the backend, must be reachable from the user's device |

Backend variables are in `.env.example` (root). For a deployed backend also set `CORS_ORIGIN` to your Vercel URL
(needed by Socket.IO) and use a real `JWT_ACCESS_SECRET`.

## Pages and rendering strategies

Matches the `npm run build` output (symbols `○` static, `ƒ` dynamic). Details: `docs/A4-rendering-strategy.md`.

| Page | Strategy | Build symbol | Why |
|---|---|---|---|
| `/` | SSG | `○` | Marketing text is the same for everybody, so it is built once and served from the CDN. |
| `/pricing` | ISR, 120 s | `○` with `Revalidate 2m` | Plans change rarely: built from `GET /plans`, then regenerated in the background at most every 2 minutes. |
| `/login`, `/register` | SSG (static shell + client form) | `○` | No user data; only the form is interactive. |
| `/dashboard` | SSR | `ƒ` | Per-user numbers behind a login must be fresh on every request. |
| `/tickets` | Dynamic server shell + client fetching (TanStack Query) | `ƒ` | Session check on the server; list, filters, search and pagination load in the browser. |
| `/tickets/[id]` | SSR + client updates | `ƒ` | First paint is server-rendered and personalised; live updates and the optimistic status change run in the browser. |
| `/admin/users` | SSR | `ƒ` | Role check on the server; non-admins get a real HTTP 403 page. |

## Tests

```
cd frontend
npm test                 # Jest + React Testing Library (15 tests)
npm run test:e2e         # Playwright (needs the backend running + seeded; builds and starts the frontend itself)
cd ..
npm run a4:newman        # Postman collection with assertions (needs the backend running)
```

First time for Playwright: `npx playwright install chromium`.
CI (`.github/workflows/ci.yml`) runs lint, type-check, unit tests and the build on every push, then Newman and Playwright against the Docker Compose backend.

## Deployment

**Frontend on Vercel:** import the GitHub repository, set **Root Directory = `frontend`**, add the two environment variables above
(`BACKEND_URL`, `NEXT_PUBLIC_SOCKET_URL` = your backend URL), deploy.
**Backend on Render** (Docker): New Web Service from this repo (root directory `.`, it finds the `Dockerfile`), set `MONGO_URI`
(MongoDB Atlas free cluster), `JWT_ACCESS_SECRET`, `CORS_ORIGIN` (= your Vercel URL), optional `REDIS_URL`.
Redis and Kafka are optional by design: without them the API runs in "degraded" mode (no cache, no events). Render free services
sleep when idle, so open the backend URL once before a demo.

---

# Backend details (Assignment 3)

Node.js 22 + Express 5 (routes > controllers > services > models), MongoDB/Mongoose, Socket.IO 4.8,
Redis 7 (cache + rate limit), Apache Kafka 3.9 (event streaming). Backend only (no frontend).

## Start everything in 5 commands

Requirements: Node.js 22, Docker (with Compose).

```bash
git clone <your-repo-url> deskflow && cd deskflow
cp .env.example .env
npm install
docker compose up -d --wait
npm run seed && npm run start:all
```

`start:all` runs three processes: the API (port 3000), `notification-service` and `audit-service`.
Check: http://localhost:3000/health/ready  -> `{"status":"ok", ...}`

**API keys:** none needed. Everything runs locally. The only secret is `JWT_ACCESS_SECRET` in `.env`
(already generated in the zip; `.env.example` has a placeholder, generate one with
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).

## Seeded users (password for all: `Password123!`)

| Tenant | admin | agents | customers |
|---|---|---|---|
| Acme | admin@acme.test | agent1@acme.test, agent2@acme.test | customer1@acme.test, customer2@acme.test |
| Globex | admin@globex.test | agent1@globex.test, agent2@globex.test | customer1@globex.test, customer2@globex.test |

Each tenant has 5 tickets (open, in_progress, resolved, closed mix).

## Project layout

```
src/
  config/        env (zod-validated), db, redis, kafka
  middleware/    requestContext (correlation id + JSON logs), auth, RBAC, validate, rateLimit, errorHandler
  models/        Tenant, User, RefreshToken, Counter, Ticket, Comment, AuditLog, ProcessedEvent
    plugins/tenantPlugin.js   <- ONE central place that enforces tenantId
  validators/    zod schemas
  services/      business logic (auth, tickets, comments, stats, cache, eventBus, health)
  controllers/ routes/
  sockets/       Socket.IO server + emitter layer
workers/         notificationService.js, auditService.js (separate processes)
scripts/         seed, tenantTest, acceptanceDemo, kafkaInit, readDlq, replayEvent, genPostman, genDiagram
public/          socket-test.html (minimal socket client)
postman/         DeskFlow.postman_collection.json
docs/            architecture.drawio (+ .svg/.png export)
```

## Test with Postman

1. Import `postman/DeskFlow.postman_collection.json` (variables like `baseUrl` are inside it).
2. Run folder **1. Auth & Tenants** first: the login requests save the tokens automatically.
3. Run folders 2-6 (each request has tests). Folder **5. Negative tests** gives the 403 / 400 / 404 / 409 / 429 screenshots.
4. For `X-Cache`: send *List tickets (agent)* twice (MISS, then HIT), do any write, send again (MISS).
5. Rate limit: send *Rate limit* request 6 times within a minute: 6th = `429` + `Retry-After`.

Or with curl:
```bash
curl -s -X POST localhost:3000/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"agent1@acme.test","password":"Password123!"}'
curl -si localhost:3000/api/v1/tickets -H "Authorization: Bearer <accessToken>"   # see X-Cache header
```

## API overview (`/api/v1`)

| Method & path | Who |
|---|---|
| POST `/tenants/register` | public: creates company + first admin |
| POST `/auth/login`, `/auth/refresh`, `/auth/logout` | public (login limited to 5/min per IP+email) |
| GET `/auth/me`, GET `/tenants/me`, PATCH `/tenants/me` (admin) | any / admin |
| GET/POST `/users`, GET/PATCH/DELETE `/users/:id` | admin (agents may read) |
| POST/GET `/tickets`, GET/PATCH `/tickets/:id`, DELETE (admin) | all roles; customers only their own |
| GET/POST `/tickets/:ticketId/comments` | all roles; customers only on own tickets |
| GET `/stats` | ticket counts per status (cached 60 s) |
| GET `/audit` | admin only, tenant-scoped, paginated |
| GET `/health/live`, `/health/ready` | public |

Ticket list filters: `status`, `priority`, `assignee` (`me` / `unassigned` / id), `q`, `page`, `limit`, `sort`.
Error format everywhere: `{"error":{"code","message","details?","correlationId"}}`.
Status workflow: open -> in_progress -> resolved -> closed; anything else = **409**.

## Sockets

Open http://localhost:3000/socket-test.html in several tabs (one per user), or run `npm run demo`.
Connect with `io(url, { auth: { token: accessToken } })`. Events: `ticket:created`, `ticket:updated`,
`comment:added`, `ticket:deleted`, `ticket:typing`, `presence:update`; client calls (all with ack):
`ticket:join`, `ticket:leave`, `ticket:typing`, `session:resume`, `presence:get`.
After a network drop or server restart the client simply calls `session:resume` with its open ticket ids:
rooms are rejoined and a fresh snapshot comes back in the acknowledgement (the test page does this automatically).

## Acceptance demonstration

Points 1-5 are automated: `npm run demo`. Tenant isolation proof: `npm run tenant-test`.

6. **Redis stopped:** `docker compose stop redis` -> API calls still return 200 (header `X-Cache: MISS`),
   `GET /health/ready` shows `"status":"degraded"`. `docker compose start redis` recovers by itself.
7. **DLQ:** switch failures on, either `touch .fail-notify` (live, no restart) or `FAIL_NOTIFY=true` in `.env` + restart.
   Change a ticket status; the notification log shows 3 failed attempts, then the event goes to `ticket.events.dlq`.
   Show it with `npm run dlq:read` or
   `docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic ticket.events.dlq --from-beginning`.
   Switch off: `rm .fail-notify`.
8. **Idempotency:** change a status (one "EMAIL SENT" line), then `npm run replay-event`: same eventId is published
   again and the log says "DUPLICATE event ignored".
9. **Kafka down:** `docker compose stop kafka`; API still works, readiness is `degraded`, events wait in memory and are
   sent when Kafka is back.

Useful: `docker compose ps`, `npm run kafka:init` (shows 3 partitions per topic), `GET /api/v1/audit` as admin.

## Design decisions (short)

1. **REST/Auth:** short-lived JWT access token (15 min) + opaque rotating refresh token stored only as SHA-256 hash;
   reusing a rotated token revokes the whole login family; logout revokes it. bcrypt for passwords. zod validates input.
2. **Multi-tenancy:** tenantId comes from the verified JWT into an AsyncLocalStorage context; a Mongoose plugin adds it
   to every query/aggregate/create and throws if it is missing, so no developer can forget it. Foreign ids simply
   do not exist for you -> 404. Unique ticket number per tenant = compound unique index `{tenantId, number}`.
3. **Socket.IO:** JWT checked in the handshake. Staff share `tenant:<id>:staff`; each user has `user:<id>`
   (customer gets only own tickets); `ticket:<id>` is joined after an authorisation check.
4. **Redis:** key = tenant + audience + normalised query, TTL 60 s, all tenant keys deleted on every write.
   `disableOfflineQueue` + timeouts: when Redis is down nothing hangs, cache is bypassed and the rate limiter fails open.
5. **Kafka:** key = `ticketId` -> same partition -> events of one ticket stay ordered. Producer is non-blocking
   (in-memory queue, retried), so API success never depends on Kafka. Delivery is at-least-once, so the consumers
   are idempotent by `eventId` (unique index). Failures: 3 attempts with back-off, then DLQ so one bad event never blocks a partition.
6. **Ops:** `/health/live` vs `/health/ready` (Mongo down = 503, Redis/Kafka down = degraded 200); pino JSON logs with a
   correlation id (header `X-Correlation-Id`, also passed to Kafka headers).

## Known limits
- Access tokens stay valid until they expire (15 min) after logout; the user's active flag/role is re-checked on every request.
- The Kafka retry queue is in memory (lost if the API crashes while Kafka is down); a Mongo outbox would fix that.
- Presence is per API instance (single node); use `@socket.io/redis-adapter` to scale out.
