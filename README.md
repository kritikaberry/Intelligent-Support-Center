# Intelligent Support Center

An AI-assisted customer support operations platform that turns raw inbound emails and calls into triaged, routed, SLA-tracked tickets — and surfaces real-time KPIs, volume trends, trending question topics, and friction points to product and support leaders.

This repository is a working MVP of the system described in [.kiro/specs/intelligent-support-center/tasks.md](.kiro/specs/intelligent-support-center/tasks.md). It is fully usable end-to-end with **mock authentication and mock integrations**, so you can run and demo it without provisioning Postgres, Redis, RabbitMQ, an email provider, or a call transcription service.

---

## What it does

The platform behaves like an AI co-pilot for a support team. Every inbound message flows through an automated pipeline:

1. **Ingest** — Receives email or call communications (mocked via webhooks/polling). Missing or malformed fields are auto-flagged for human review.
2. **Understand** — A sentiment analyzer scores customer emotion (-1.0 to +1.0) and classifies it as Positive / Neutral / Negative. An urgency detector reads the content and assigns Low / Medium / High / Critical.
3. **Triage** — Combines sentiment and urgency to assign a Priority (P1–P4), classifies the Category (Bug / Feature Request / Question / Technical Issue / Billing / Other) from keywords, and infers the Region from customer signals.
4. **Route** — Picks the best available support team member by expertise, region, and current workload. Unroutable tickets land in an overflow queue.
5. **Track** — Computes per-priority SLA deadlines, tracks response and resolution times, transitions ticket state (`active` → `pending_reply` → `active` → `closed`), and detects stale (24h+ no response) and follow-up (72h+ pending) tickets.
6. **Notify** — Pushes notifications to support members on assignment, staleness, customer reply, and escalation via in-app (WebSocket) and a mocked email channel with retry + dead-letter queue.
7. **Analyze** — Aggregates time-series ticket volume, detects spikes (50%+ above the 7-day average), correlates spikes with feature launches, surfaces trending question topics, ranks the most frequent bugs, computes a friction score per product feature, and groups negative-sentiment tickets by category.
8. **Export** — Provides CSV export for volume trends, question topics, and bug frequency.

The dashboard is a real-time React UI: KPIs, distribution charts, stale and pending-reply lists, a 30-day/12-week volume chart with spike markers and feature-launch overlays, top question topics, top bugs, friction scores, recent tickets with one-click respond/close, a notification feed, and toast alerts pushed live over WebSocket.

---

## Tech stack

### Backend ([backend/](backend/))
- Node.js + TypeScript 5 (strict)
- Express 4 (REST API), `ws` (WebSocket), `cors`, `uuid`
- Pure-function NLP for sentiment and urgency (keyword-based, designed so an ML model can swap in)
- In-memory stores stand in for Postgres / Redis / RabbitMQ
- Typed `EventEmitter` for event-driven processing
- `tsx` for development, `tsc` for builds

### Frontend ([frontend/](frontend/))
- React 18 + TypeScript 5 + Vite 5
- `recharts` for trend visualization
- Hand-written CSS theme (no UI framework dependency)
- Native WebSocket for live KPI and notification updates

### Mocked integrations
- **Auth** — bearer-token middleware in [backend/src/api/auth.ts](backend/src/api/auth.ts) with demo accounts
- **Email + call ingestion** — [backend/src/services/mockReceivers.ts](backend/src/services/mockReceivers.ts) and `POST /api/simulate/ticket` simulate inbound traffic
- **Notification delivery** — [backend/src/services/notificationService.ts](backend/src/services/notificationService.ts) simulates email/in-app delivery with exponential backoff retry and a dead-letter queue
- **Persistence** — [backend/src/stores/index.ts](backend/src/stores/index.ts) is an in-memory shim with the same surface as a future Postgres/Redis layer

---

## Quick start

### Prerequisites
- Node.js 18 or newer (tested on Node 20 and 25)
- npm 9+

### 1. Install backend
```bash
cd backend
npm install
```

### 2. Install frontend
```bash
cd ../frontend
npm install
```

### 3. Run the backend
```bash
cd ../backend
npm run dev        # hot reload via tsx watch
# or
npm start          # one-shot run via tsx
# or
npm run build && node dist/index.js   # compiled run
```
The backend listens on `http://localhost:4000` and a WebSocket on `ws://localhost:4000/ws`. On first start it seeds ~220 historical tickets, 5 support team members, 2 feature launches, and replays a batch of curated communications through the live pipeline.

### 4. Run the frontend
In a second terminal:
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api/*` and `/ws` to the backend.

### 5. Sign in (mock auth)
Use either demo account (password is `demo` for both):
- `manager` — Support Manager (full visibility, all panels)
- `agent` — Support Agent (their own assignments and notifications)

---

## Demo flow

Once logged in:

1. The **Real-time KPIs** strip shows active / stale / pending counts, SLA compliance for day/week/month, and average response/resolution times.
2. **Distribution** panels visualize tickets by priority, category, and region as horizontal bars.
3. Click **Simulate ticket** in the top bar to feed a random communication through the full pipeline. The KPIs and toasts update over WebSocket.
4. Click **Simulate burst (8)** to fire eight in a row — you should see distributions shift and possibly a stale flag emerge.
5. Click **Submit incoming email** to compose a customer message yourself. Watch how priority + region + category are inferred.
6. In **Trends & launches**, change granularity to weekly, filter by category or region, and try adding a new launch — markers appear on the chart and the impact card computes before/after volume.
7. The **Operations** section lists stale tickets and pending-reply tickets with elapsed hours and follow-up flags.
8. **Insights** shows top question topics (with trending badges) and top reported bugs (with critical badges) plus per-feature friction scores.
9. The **Recent tickets** table lets you click Respond / Customer reply / Close on any ticket. Each transition fires events and updates SLA and metrics.
10. Use the **Export CSV** buttons on the trend, topics, and bugs panels to download data.

---

## Project layout

```
.
|-- backend/
|   |-- src/
|   |   |-- index.ts                # HTTP + WS bootstrap
|   |   |-- api/                    # Express routes, auth, WebSocket
|   |   |-- pipeline/               # parser, sentiment, urgency, triage, routing
|   |   |-- services/               # ticket lifecycle, SLA, metrics, trends, topics, bugs, notifications, launches, export
|   |   |-- stores/                 # in-memory replacements for Postgres/Redis/RabbitMQ
|   |   |-- seed/                   # team members + historical ticket seeding
|   |   |-- types/                  # shared TypeScript types
|   |   `-- utils/                  # config, typed event bus
|   `-- package.json
|-- frontend/
|   |-- src/
|   |   |-- pages/                  # LoginPage, DashboardPage
|   |   |-- components/             # KPI cards, charts, tables, panels, toasts
|   |   |-- api/client.ts           # fetch wrapper + token storage
|   |   |-- hooks/useWebSocket.ts   # live updates
|   |   `-- types/                  # frontend types mirroring the API
|   |-- vite.config.ts              # proxy /api and /ws to backend
|   `-- package.json
`-- .kiro/specs/intelligent-support-center/   # original spec (requirements, design, tasks)
```

---

## Key REST endpoints

| Endpoint | Description |
| --- | --- |
| `POST /api/auth/login` | Mock login. Returns `{ user, token }`. |
| `GET /api/auth/me` | Echo current user. |
| `GET /api/metrics/realtime` | Live KPI snapshot. |
| `GET /api/tickets` | List tickets (filter by `status`, `category`, `region`). |
| `GET /api/tickets/:id` | Ticket detail with event history. |
| `POST /api/tickets/:id/respond` | Mark support response. |
| `POST /api/tickets/:id/customer-reply` | Record a customer reply. |
| `POST /api/tickets/:id/close` | Close ticket and compute SLA outcome. |
| `GET /api/stale-tickets` | Stale list with elapsed hours. |
| `GET /api/pending-reply` | Pending-reply list with follow-up flag. |
| `GET /api/trends/volume` | Daily/weekly volume with spike flags. |
| `GET /api/launches` / `POST /api/launches` | Manage feature launches. |
| `GET /api/launches/:id/impact` | Pre/post volume + top categories. |
| `GET /api/topics` | Top question topics (week / month, optional category filter). |
| `GET /api/bugs` | Top bugs by frequency, with critical flagging. |
| `GET /api/friction` | Per-feature friction scores + negative-sentiment groups. |
| `GET /api/notifications` | Notification feed. |
| `POST /api/ingest/email` | Submit an incoming email through the pipeline. |
| `POST /api/ingest/call` | Submit a call transcript through the pipeline. |
| `POST /api/simulate/ticket` | Generate one random ticket. |
| `POST /api/simulate/burst` | Generate a burst (default 8). |
| `POST /api/simulate/scan-stale` | Force a staleness scan. |
| `GET /api/export/{volume,topics,bugs}` | Stream a CSV file. |
| `WS /ws` | Live `metrics`, `ticket_created`, `ticket_updated`, `notification` events. |

All `/api/*` endpoints except `/api/auth/login` require an `Authorization: Bearer <token>` header.

---

## Configuration

Backend behavior is configurable via environment variables (see [backend/src/utils/config.ts](backend/src/utils/config.ts)):

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `4000` | HTTP + WS port. |
| `SLA_P1_HOURS` / `SLA_P2_HOURS` / `SLA_P3_HOURS` / `SLA_P4_HOURS` | `1 / 4 / 8 / 24` | SLA durations per priority. |
| `STALE_SINCE_CREATION_HOURS` | `24` | Hours after creation with no response before stale. |
| `STALE_SINCE_LAST_REPLY_HOURS` | `48` | Hours after a customer reply with no response before stale. |
| `FOLLOW_UP_HOURS` | `72` | Pending-reply tickets older than this are flagged for follow-up. |
| `STALE_SCAN_INTERVAL_MS` | `30000` | Background scanner interval. |
| `TRENDING_TOPIC_THRESHOLD` | `20` | Tickets per 7 days to mark a topic trending. |
| `CRITICAL_BUG_THRESHOLD` | `10` | Reports per 7 days to mark a bug critical. |
| `SPIKE_RATIO` | `1.5` | Multiplier over the previous 7-day average to flag a spike. |

---

## Replacing the mocks with real services

The mock layers are isolated so production integrations can drop in without touching business logic:

- Swap [backend/src/stores/index.ts](backend/src/stores/index.ts) for a Postgres-backed implementation with the same interface.
- Replace the Redis-style helpers (`cacheGet`, `cacheSet`, `cacheInvalidate`) with an `ioredis` client.
- Replace [backend/src/services/notificationService.ts](backend/src/services/notificationService.ts) `deliver()` with a real email provider (e.g. SES, SendGrid) and a RabbitMQ-backed queue.
- Replace [backend/src/api/auth.ts](backend/src/api/auth.ts) with a real IdP (JWT validation, OAuth) — the surrounding `req.user` contract is already in place.
- Wire [backend/src/services/mockReceivers.ts](backend/src/services/mockReceivers.ts) to your inbound email webhook and call transcription provider.
- The pure pipeline functions (`analyzeSentiment`, `detectUrgency`, etc.) are designed to be replaced with ML model calls without changing callers.

---

## Scripts reference

### Backend
- `npm run dev` — watch mode (tsx watch)
- `npm start` — one-shot run (tsx)
- `npm run build` — compile to `dist/`
- `npm run typecheck` — type-only check

### Frontend
- `npm run dev` — Vite dev server on port 5173 with API/WS proxying
- `npm run build` — type-check then production build
- `npm run preview` — preview the production build
- `npm run typecheck` — type-only check
