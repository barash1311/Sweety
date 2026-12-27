# Sweety — Blood Glucose Tracker

A personal blood glucose tracking web application built with **React**, **Node.js/Express**, and **PostgreSQL (Prisma)** as a full-stack take-home engineering assignment for Kenpath.

Sweety allows users to securely record up to four blood glucose readings per calendar day (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`), review and manage their reading history, generate daily / month-to-date / previous-month summaries, and visualize monthly slot-wise trends.

> **Scope note:** Sweety is a personal tracking tool. It does not provide medical diagnoses, treatment recommendations, clinical risk classifications, or AI-generated medical advice.

---

## Screenshots

| Login | Registration |
| --- | --- |
| ![Login screen](docs/screenshots/01-login.png) | ![Registration screen](docs/screenshots/02-registration.png) |

| Patient Dashboard | Add Reading |
| --- | --- |
| ![Patient dashboard](docs/screenshots/03-patient-dashboard.png) | ![Add reading modal](docs/screenshots/04-add-reading.png) |

| Validation Error | Reading History |
| --- | --- |
| ![Validation error](docs/screenshots/05-validation-error.png) | ![Reading history](docs/screenshots/06-reading-history.png) |

| Reports | Monthly Trends |
| --- | --- |
| ![Reports](docs/screenshots/07-reports.png) | ![Monthly trends chart](docs/screenshots/08-monthly-trends.png) |

| Doctor Dashboard | Doctor Read-Only Patient Report |
| --- | --- |
| ![Doctor dashboard](docs/screenshots/09-doctor-dashboard.png) | ![Doctor patient report](docs/screenshots/10-doctor-patient-report.png) |

| Mobile Dashboard (390×844) | Mobile Reports (390×844) |
| --- | --- |
| ![Mobile dashboard](docs/screenshots/11-mobile-dashboard.png) | ![Mobile reports](docs/screenshots/12-mobile-reports.png) |

---

## Features

- **Secure authentication:** Register, log in, log out, and restore sessions using bcrypt-hashed passwords and HTTP-only SameSite JWT cookies.
- **Per-user data isolation:** Every reading, report, and trend query is scoped strictly to the authenticated user.
- **Daily slot tracking:** Up to four readings per calendar day (`MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`), measured in `mg/dL`.
- **Full CRUD:** Add, edit (value, date, or slot), and delete readings with confirmation and automatic query invalidation.
- **Strict validation:** Both client-side (React Hook Form + Zod) and server-side (Zod + PostgreSQL constraints) enforce all business rules and exact error messages.
- **Reading history:** Paginated history with optional date-range filters, responsive desktop table, and mobile card layout.
- **Calendar-based reports:** Daily, month-to-date (ending on selected date), and full previous calendar month summaries using PostgreSQL aggregations.
- **Interactive monthly trends:** Multi-series Recharts line chart with distinct accessible colors per slot, missing values shown as gaps (no zero substitution), and month switching.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite, JavaScript (ES modules), React Router, Tailwind CSS, TanStack Query, React Hook Form, Zod, Recharts, Lucide React |
| Backend | Node.js (20+ LTS / 22 recommended), Express, JavaScript (ES modules), PostgreSQL, Prisma 6, bcrypt, jsonwebtoken, cookie-parser, Zod, Helmet, CORS, express-rate-limit |
| Testing | Vitest, Supertest, React Testing Library, `@testing-library/user-event`, jsdom |
| Tooling | ESLint 9, Prettier, Docker, Docker Compose, GitHub Actions, npm workspaces |

---

## Architecture Overview

Sweety uses a clean npm-workspaces monorepo with clear separation of concerns:

```
sweety/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── api/             # Centralized fetch client, API modules, TanStack Query keys
│   │   ├── components/
│   │   │   ├── common/      # Reusable accessible UI primitives
│   │   │   ├── dashboard/   # Summary stat cards and daily slot cards
│   │   │   ├── readings/    # Reusable create/edit reading form modal
│   │   │   └── reports/     # Report summary cards and Recharts trend chart
│   │   ├── hooks/           # TanStack Query hooks (auth, readings, reports)
│   │   ├── layouts/         # Responsive sidebar & mobile drawer app shell
│   │   ├── pages/           # Login, Register, Dashboard, History, Reports
│   │   ├── routes/          # Protected and guest route guards
│   │   ├── utils/           # Date formatting and slot metadata
│   │   └── validations/     # Zod schemas matching backend rules
│   ├── tests/               # React Testing Library component tests
│   ├── Dockerfile
│   ├── nginx.conf           # Serves SPA and proxies /api to backend
│   └── vite.config.js
├── server/                  # Express + Prisma backend
│   ├── prisma/
│   │   ├── migrations/      # Version-controlled SQL migrations
│   │   ├── schema.prisma    # PostgreSQL schema
│   │   └── seed.js          # Idempotent demo seed script
│   ├── src/
│   │   ├── config/          # Env validation & Prisma singleton
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── middleware/      # Auth, CSRF origin check, centralized error handler
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic & database operations
│   │   ├── utils/           # Date math, slots, JWT/cookie helpers, response envelope
│   │   ├── validations/     # Strict Zod request schemas
│   │   ├── app.js           # Express app factory (testable via Supertest)
│   │   └── server.js        # HTTP startup & graceful shutdown
│   ├── tests/
│   │   ├── helpers/         # Test DB guard, env setup, auth helper
│   │   ├── integration/     # Auth, readings, reports, trends, health tests
│   │   └── unit/            # Date & timezone utility tests
│   └── Dockerfile
├── docs/screenshots/
├── .github/workflows/ci.yml
├── docker-compose.yml
├── .env.example
├── eslint.config.js
└── package.json
```

---

## Database Design

Two primary PostgreSQL models managed via Prisma migrations:

### `User` (`users`)
- `id`: `UUID` primary key
- `name`: `VARCHAR(120)` not null
- `email`: `VARCHAR(254)` unique, normalized (trimmed & lowercased)
- `password_hash`: `TEXT` not null (bcrypt hash)
- `created_at`, `updated_at`: timestamps

### `Reading` (`readings`)
- `id`: `UUID` primary key
- `user_id`: `UUID` foreign key → `users.id` (`ON DELETE CASCADE`)
- `reading_date`: PostgreSQL `DATE` (no timezone shift)
- `slot`: `ReadingSlot` enum (`MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`)
- `value`: `INTEGER` not null
- `created_at`, `updated_at`: timestamps

### Database-Level Integrity Constraints
1. `UNIQUE (user_id, reading_date, slot)` — combined with the 4-value `ReadingSlot` enum, this guarantees at most one reading per slot per day and at most four readings per day, even under concurrent requests.
2. `CHECK (value >= 40 AND value <= 600)` — prevents invalid glucose values at the storage layer.
3. `UNIQUE (email)` — guarantees normalized email uniqueness.

---

## Prerequisites

- **Node.js** `>= 20.0.0` (Node 22 LTS recommended)
- **npm** `>= 10`
- **PostgreSQL** `>= 14` (for local non-Docker development)
- **Docker & Docker Compose** (optional, for containerized startup)

---

## Environment Configuration

Copy the template and fill in your local secrets:

```bash
cp .env.example .env
```

Key environment variables:

| Variable | Description | Default / Example |
| --- | --- | --- |
| `NODE_ENV` | Runtime mode | `development` |
| `PORT` | Backend API port | `5000` |
| `POSTGRES_USER` | Postgres user (Docker) | `postgres` |
| `POSTGRES_PASSWORD` | Postgres password (replace locally) | *(required for Docker)* |
| `POSTGRES_DB` | Postgres DB name | `sweety_db` |
| `DATABASE_URL` | Primary PostgreSQL connection URL | `postgresql://.../sweety_db` |
| `TEST_DATABASE_URL` | Isolated test database URL (must contain `test`) | `postgresql://.../sweety_test_db` |
| `JWT_SECRET` | Signing secret (min 32 chars; generate with `openssl rand -hex 32`) | *(required)* |
| `JWT_EXPIRES_IN` | JWT expiration duration | `7d` |
| `CLIENT_ORIGIN` | Allowed frontend origin(s) for CORS & CSRF checks | `http://localhost:5173` |
| `APP_TIMEZONE` | IANA timezone for "today" and future-date checks | `Asia/Kolkata` |
| `COOKIE_SECURE` | Set `false` for plain-HTTP local Docker; defaults to `true` in production | `false` (Docker) |
| `VITE_API_URL` | Public frontend API base URL | `/api` |

> Never commit `.env` files, real credentials, or JWT secrets. Never expose secrets through `VITE_*` variables.

---

## Running with Docker Compose

1. Configure `.env` with a strong `JWT_SECRET` and `POSTGRES_PASSWORD`.
2. Start PostgreSQL, the API (auto-applies Prisma migrations on startup), and the Nginx-served React frontend:

```bash
docker compose up --build
```

3. Seed demo data (optional, non-production only):

```bash
docker compose exec -e NODE_ENV=development api node prisma/seed.js
```

4. Access the app at `http://localhost:8080` (API proxied at `/api`).

---

## Running Locally (Without Docker)

1. Install dependencies from the repository root:

```bash
npm install
```

2. Ensure PostgreSQL is running and create two databases:

```bash
createdb sweety_db
createdb sweety_test_db
```

3. Configure `.env` (and copy to `server/.env` if running Prisma CLI directly from `server/`).

4. Generate the Prisma client and apply migrations:

```bash
npx --workspace=server prisma generate
DATABASE_URL="postgresql://localhost:5432/sweety_db" npx --workspace=server prisma migrate deploy
DATABASE_URL="postgresql://localhost:5432/sweety_test_db" npx --workspace=server prisma migrate deploy
```

5. Seed the demo account (idempotent; blocked when `NODE_ENV=production`):

```bash
npm run db:seed
```

6. Start backend and frontend:

```bash
npm run dev:server   # http://localhost:5000
npm run dev:client   # http://localhost:5173 (proxies /api -> localhost:5000)
```

> **macOS note:** macOS AirPlay Receiver uses port `5000` by default. If you encounter `403 AirTunes` responses locally, start on another port:
>
> ```bash
> PORT=5001 npm run dev:server
> API_PROXY_TARGET=http://localhost:5001 npm run dev:client
> ```

---

## Role Permissions

| Capability | `PATIENT` | `DOCTOR` |
| --- | :---: | :---: |
| Public self-registration | Yes | No (seed/admin only) |
| Create, edit, delete own readings | Yes | No (`403`) |
| View own history, reports, and trends | Yes | No |
| List explicitly assigned patients | No (`403`) | Yes |
| View reports & trends for assigned patients | No (`403`) | Yes (read-only) |
| View unassigned patient reports | No | No (`404`) |
| Self-assign patients | No | No (prevented by API & DB `CHECK`) |

> Doctor accounts and patient assignments are created exclusively via the controlled seed script (`server/prisma/seed.js`). Public registration always assigns `role: 'PATIENT'` and rejects any client-supplied role field.

---

## Demo Credentials

For local demonstration only (blocked when `NODE_ENV=production`):

| Role | Name | Email | Password | Assigned to Doctor? |
| --- | --- | --- | --- | --- |
| `PATIENT` | Demo User | `demo@sweety.example` | `SweetyDemo123!` | Yes |
| `PATIENT` | Aarav Patel | `patient2@sweety.example` | `SweetyDemo123!` | Yes |
| `PATIENT` | Meera Nair | `patient3@sweety.example` | `SweetyDemo123!` | No (isolation demo) |
| `DOCTOR` | Dr. Priya Verma | `doctor@sweety.example` | `SweetyDoctor123!` | — |

Running `npm run db:seed` multiple times will not duplicate users, readings, or assignments, and will not overwrite unrelated users' data.

---

## Running Tests, Screenshots & Demo Recording

```bash
# ESLint across client, server, e2e, and scripts
npm run lint

# Backend integration & unit tests (35 tests against sweety_test_db)
npm run test:server

# Frontend React Testing Library tests (15 tests)
npm run test:client

# Playwright end-to-end tests (15 tests against isolated sweety_e2e_db)
npm run test:e2e
npm run test:e2e:headed
npm run test:e2e:ui
npm run test:e2e:mobile
npm run test:e2e:report

# Production frontend build
npm run build

# Regenerate all 12 screenshots (with dev servers running)
npm run demo:screenshots

# Record & export Sweety_Product_Demo.mp4 via Playwright + FFmpeg (gitignored)
npm run demo:record
```

### Why Redis & BullMQ Were Deferred
For a single-instance personal glucose tracker with synchronous PostgreSQL aggregations, adding Redis or BullMQ would add operational complexity without solving a real requirement. Both can be introduced later if multi-instance rate limiting, email reminders, or background PDF report exports are needed.

---

## API Endpoint Reference

All responses use a consistent JSON envelope:

- Success: `{ "success": true, "data": { ... } }` (plus `pagination` on list endpoints)
- Error: `{ "success": false, "error": { "code": "...", "message": "..." } }`

### Health
- `GET /api/health` — Returns API status and timestamp.

### Authentication
- `POST /api/auth/register` — Creates user, sets HTTP-only cookie (`201`).
- `POST /api/auth/login` — Verifies credentials, sets HTTP-only cookie (`200`).
- `POST /api/auth/logout` — Clears auth cookie (`200`).
- `GET /api/auth/me` — Returns current authenticated user (`200` / `401`).

### Readings (protected)
- `POST /api/readings` — Create reading (`201` / `400` / `409`).
- `GET /api/readings?from=YYYY-MM-DD&to=YYYY-MM-DD&page=1&limit=20` — Paginated list ordered by date descending, then logical slot order (`200`).
- `GET /api/readings/:id` — Fetch single reading owned by user (`200` / `404`).
- `PATCH /api/readings/:id` — Partial update of `value`, `readingDate`, or `slot` (`200` / `400` / `404` / `409`).
- `DELETE /api/readings/:id` — Delete reading owned by user (`204` / `404`).

### Reports & Trends (protected)
- `GET /api/reports?date=YYYY-MM-DD` — Returns `daily`, `monthToDate`, and `previousMonth` summaries with `{ highest, lowest, average, count }` (and `daily.readings`). Empty periods return `null` stats and `count: 0`.
- `GET /api/reports/trends?month=YYYY-MM` — Returns one entry per calendar day in the month with actual `mg/dL` values or `null` for missing slots.

---

## Validation Rules

| Rule | Error Message |
| --- | --- |
| Missing glucose value | `Please enter a glucose value.` |
| Value `< 40`, `> 600`, decimal, or non-integer | `Value must be a whole number between 40 and 600 mg/dl.` |
| Duplicate slot on same date | `You already have a/an <Slot label> reading for this date.` |
| More than 4 readings on same date (takes priority when full) | `You can add only 4 readings per day.` |
| Future date | `Date cannot be in the future.` |
| Invalid calendar date (e.g. `2026-02-30`) | `Please provide a valid date in YYYY-MM-DD format.` |
| Empty PATCH or unknown fields (including `userId`) | `400` validation error |

---

## Key Engineering Decisions

1. **PostgreSQL over MongoDB:** Relational integrity, native `DATE` type, `ENUM` slots, composite unique indexes, `CHECK` constraints, and SQL aggregations (`MIN`, `MAX`, `AVG`, `COUNT`) fit structured time-series health logs naturally.
2. **Composite unique constraint + race-condition handling:** Concurrent requests to create the same slot (or a 5th reading) cannot bypass uniqueness because PostgreSQL enforces `UNIQUE (user_id, reading_date, slot)`. The service catches `P2002` and re-checks the daily count so the caller always receives the right `409` message.
3. **Calendar-date safety (`APP_TIMEZONE`):** Reading dates are treated as calendar dates (`YYYY-MM-DD`) stored as PostgreSQL `DATE` values so UTC servers never shift a reading to the previous or next day.
4. **Database-level aggregation:** Reports use `prisma.reading.aggregate` so full user histories are never loaded into Node memory, and averages are always computed across *individual readings* (rounded to 1 decimal place), never as an unweighted average of daily averages.
5. **Cookie-based JWT + CSRF protection:** Tokens are stored in HTTP-only `SameSite=Lax` cookies (`Secure` in production), never in `localStorage`. State-changing `/api` requests verify trusted `Origin`/`Referer` headers against `CLIENT_ORIGIN`, and Nginx proxies `/api` on the same origin in Docker.
6. **Cross-user isolation & cache hygiene:** Every protected operation derives `userId` exclusively from the verified JWT context and returns `404` for missing or unauthorized records. On login, registration, and logout, the frontend clears TanStack Query's cache so no private data leaks across accounts.

---

## Known Limitations & Trade-offs

- **Stateless JWT logout:** Logging out clears the browser cookie, but a previously captured JWT remains valid until expiration (`JWT_EXPIRES_IN`). A production system requiring immediate revocation would add a token blocklist or database-backed session table.
- **No password reset / email verification flow:** Kept out of scope to keep the assignment focused on core requirements.
- **Rate limiter uses in-memory store:** Appropriate for a single-instance deployment; multi-instance deployments would switch to a shared store (e.g., Redis).

## Future Improvements

- Refresh-token rotation and server-side session revocation.
- CSV/PDF export for sharing logs with healthcare providers.
- Optional Playwright E2E test suite running inside CI.
- Code-splitting Recharts into a lazy-loaded chunk to reduce initial bundle size.
