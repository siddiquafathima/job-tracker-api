# Job Application Tracker

A full-stack job application tracker — built to directly match the stack requested in
Outbox's SDE Internship JD: **Node.js, TypeScript, MySQL, React, Tailwind CSS, Git,
API design and documentation.**

## Why this project exists

A real, working full-stack app in the exact tech stack a role asks for, rather than
a generic tutorial project. Every "must-have" skill in the JD is demonstrated with
working, tested code — not just listed on a resume.

| JD requirement | Where it's demonstrated |
|---|---|
| Node.js | `backend/src/` — Express server |
| TypeScript | Entire backend + frontend, `strict: true` |
| MySQL | `backend/db/schema.sql` — hand-written schema, raw parameterized SQL via `mysql2` |
| Git | Full commit history |
| Demonstrable portfolio | This repo — live, running, tested |
| API Design and Documentation | Swagger/OpenAPI docs auto-generated at `/docs` |
| React.js | `frontend/src/` — React 19 + TypeScript |
| Tailwind CSS | Tailwind v4, entire frontend |
| Unit and integration tests | 26 Jest + Supertest tests, backend |

## Architecture

```
job-tracker-api/
├── backend/                 # Node.js + Express + TypeScript + MySQL
│   ├── src/
│   │   ├── app.ts           # Express app factory (testable, no server start)
│   │   ├── server.ts        # Entry point — starts the HTTP server
│   │   ├── db.ts            # MySQL connection pool
│   │   ├── swagger.ts       # OpenAPI spec config
│   │   ├── types.ts         # Shared TypeScript types
│   │   ├── middleware/
│   │   │   └── auth.ts      # JWT verification middleware
│   │   ├── controllers/
│   │   │   ├── authController.ts
│   │   │   └── applicationController.ts
│   │   ├── routes/
│   │   │   ├── authRoutes.ts        # + Swagger JSDoc annotations
│   │   │   └── applicationRoutes.ts # + Swagger JSDoc annotations
│   │   └── __tests__/
│   │       ├── auth.test.ts
│   │       └── applications.test.ts
│   ├── db/
│   │   └── schema.sql       # Run once to set up MySQL tables
│   ├── .env.example
│   ├── tsconfig.json
│   ├── jest.config.js
│   └── package.json
├── frontend/                 # React + TypeScript + Tailwind CSS (Vite)
│   └── src/
│       ├── api/client.ts     # Axios client, auto-attaches JWT
│       ├── context/AuthContext.tsx
│       ├── components/       # StatusBadge, NewApplicationForm, ProtectedRoute
│       └── pages/            # LoginPage, DashboardPage
└── screenshots/
```

## Features

- **JWT authentication** — register/login, bcrypt-hashed passwords, protected routes
- **Password reset flow** — forgot-password generates a time-limited reset token (1 hour expiry); reset-password consumes it. No email service is wired up, so the token is returned directly in the API response for local/dev use instead of being emailed — clearly marked as a dev-only shortcut in both the code and UI. In a real deployment this would be emailed, never returned in a response.
- **Confirm-password validation** — live match/mismatch feedback on both registration and password reset
- **CRUD** for job applications — company, role, status, applied date, notes
- **Status filtering** — filter applications by Applied / Interview / Offer / Rejected
- **Stats dashboard** — live counts grouped by status
- **Inline status updates** — change an application's status directly from the list
- **API documentation** — full Swagger UI at `/docs`, generated from route annotations
- **Motion/animation** — Framer Motion throughout the frontend: page transitions, animated stat cards, list item enter/exit, live password-match feedback, and a small celebration animation when an application is marked "Offer"

## A note on email validation

Email format is validated (`user@domain.tld` shape), but no validation here can
catch a real-world typo like `gmail.co` vs `gmail.com` — that requires actually
sending a verification email and confirming the domain accepts mail, which
needs an email service (e.g. SendGrid, SES) that isn't part of this project's
scope. Worth knowing as a known limitation rather than something silently
broken.

## A bug found and fixed: tests were sharing the dev database

Early versions of the Jest suite reset data with `DELETE FROM job_applications`
and `DELETE FROM users` in `beforeAll` — using the **same database** as local
development (`job_tracker`). Running `npm test` while manually testing the app
silently wiped all real dev data, including manually-entered job applications,
leaving only the test suite's own fixture users behind.

**The fix:** tests now load a completely separate `.env.test` (pointing to a
dedicated `job_tracker_test` database) via a Jest `setupFiles` hook
(`jest.setup.ts`) that runs before any test file — or anything it imports,
including the DB connection module — executes. `npm test` can no longer touch
dev data under any circumstance, verified by seeding fake "real" data in dev,
running the full suite, and confirming the dev data was untouched afterward.

This is a good example of why tests should never share infrastructure with
the environment they're meant to be safely exercising against.

## Tech stack

| Layer | Tools |
|---|---|
| Backend | Node.js, Express, TypeScript |
| Database | MySQL, raw parameterized SQL via `mysql2` (no ORM — direct SQL control) |
| Auth | JWT (`jsonwebtoken`), bcrypt password hashing (`bcryptjs`) |
| API docs | `swagger-jsdoc` + `swagger-ui-express` |
| Testing | Jest + Supertest (20 tests, integration-style against the real app + DB) |
| Frontend | React 19, TypeScript, Tailwind CSS v4, Vite, Framer Motion |
| Routing | React Router |
| HTTP client | Axios |

## Why raw SQL instead of an ORM (Prisma/TypeORM)

Prisma was the original plan, but its binary engine download was blocked in the
build environment. The pivot to hand-written parameterized SQL via `mysql2` turned
out to be a better fit for this JD anyway — the role explicitly asks for
"implement and optimize database structures," which raw SQL demonstrates more
directly than an ORM abstraction layer would.

## Running it locally

### Prerequisites
- Node.js 18+
- MySQL 8+ running locally

### 1. Set up the database
```bash
mysql -u root -p
```
```sql
CREATE DATABASE job_tracker;
CREATE DATABASE job_tracker_test;
CREATE USER 'jobtracker'@'localhost' IDENTIFIED BY 'yourpassword';
GRANT ALL PRIVILEGES ON job_tracker.* TO 'jobtracker'@'localhost';
GRANT ALL PRIVILEGES ON job_tracker_test.* TO 'jobtracker'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```
```bash
mysql -u jobtracker -p job_tracker < backend/db/schema.sql
mysql -u jobtracker -p job_tracker_test < backend/db/schema.sql
```

Two databases: `job_tracker` for actual dev use, `job_tracker_test` exclusively
for the test suite. See "A bug found and fixed" below for why this separation
matters.

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env
cp .env.test.example .env.test
# edit .env with your DATABASE_URL (job_tracker) and a JWT_SECRET
# edit .env.test with your DATABASE_URL (job_tracker_test)
npm run dev
```
Backend runs on `http://localhost:4000`. API docs at `http://localhost:4000/docs`.

If you already had `job_tracker` set up before the password-reset feature
existed, apply the migration to both databases:
```bash
mysql -u jobtracker -p job_tracker < backend/db/migrations/001_add_password_reset.sql
mysql -u jobtracker -p job_tracker_test < backend/db/migrations/001_add_password_reset.sql
```

### 3. Run backend tests
```bash
npm test
```
Expect **26 passing tests**.

### 4. Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173` and proxies `/api` calls to the backend automatically (see `vite.config.ts`).

## Screenshots

<!-- Add your screenshots to the screenshots/ folder, then reference them below, e.g.: -->
<!-- ![Login page](screenshots/login.png) -->
<!-- ![Dashboard](screenshots/dashboard.png) -->
<!-- ![Swagger docs](screenshots/swagger-docs.png) -->
<!-- ![Passing tests](screenshots/tests-passing.png) -->


## Screenshots

**Login**
![Login page](screenshots/login-page.png)

**Dashboard with applications**
![Dashboard](screenshots/dashboard-with-applications.png)

**API documentation (Swagger UI)**
![Swagger docs](screenshots/swagger-docs.png)

**Full test suite passing**
![Tests passing](screenshots/tests-passing.png)

**Confirm password validation**
![Register](screenshots/register-confirm-password.png)

**Forgot password flow**
![Forgot password](screenshots/forgot-password.png)

**Offer celebration**
![Celebration](screenshots/offer-celebration.png)


## Author

**Siddiqua Fathima** — [GitHub](https://github.com/siddiquafathima)
