# Campus Booking

Campus Booking lets campus users reserve meeting rooms and administrators manage reservations and room keys. The Vue frontend calls a NestJS API backed by Prisma and PostgreSQL.

![Rooms page wireframe](resource/Web-page/Room.png)

## Local setup

Install Node.js 22.18+ with npm and start Docker. Run these PowerShell commands from the repository root.

```powershell
npm ci
Copy-Item .env.example .env
Set-Location backend
npm ci
Copy-Item .env.example .env
```

In `backend/.env`, replace the local password placeholder in both `POSTGRES_PASSWORD` and `DATABASE_URL`. Use the same port, account, and password in the connection string. Set `JWT_SECRET` to a randomly generated secret of at least 32 bytes. Set different `SEED_ADMIN_PASSWORD` and `SEED_USER_PASSWORD` values with at least 8 characters each. Keep `CORS_ORIGINS` set to the exact Vite origin. List multiple origins separated by commas if needed.

```powershell
docker compose up -d --wait
npm run generate
npm run db:deploy
npm run db:seed
npm run dev
```

From the repository root in a second terminal, run `npm run dev` and open the address Vite prints. The example frontend environment points to `http://localhost:3000`. Set `VITE_API_URL` and restart Vite if the backend port changes.

The API binds to loopback with the example configuration. On a newly seeded database, sign in as `admin@example.test` with `SEED_ADMIN_PASSWORD` or as `pisey@example.test` or `sokha@example.test` with `SEED_USER_PASSWORD`. Rerunning the seed preserves existing passwords. New campus users can register from the sign-in page. Refreshing the page requires signing in again.

If sign-in reports a missing API address, check the repository-root `.env` for `VITE_API_URL` and restart Vite. If the browser cannot reach the API, check that NestJS is running and that `CORS_ORIGINS` includes the exact browser origin, including its port.

## Reserve a room

1. Sign in as a campus user.
2. Pick the date and time in Rooms.
3. Choose an available room.
4. Enter a meeting title, review the details and confirm.
5. Open My Bookings to see the reservation.

Use **Edit booking** in My Bookings to change an upcoming confirmed reservation you own. To check an exact time for a room, open its details and use **Check availability**.

The administrator profile opens **Bookings & Keys** from the main navigation and **Reports** from the account menu. Reports includes booking totals by room and status. Returning a key completes that booking and releases the remaining time. The seed includes a past-due key for Sokha. The seed is repeatable and preserves existing bookings.

The [SPEC](docs/SPEC.md#user-stories-and-acceptance-criteria) records the final story statuses. Administrator room changes are currently available through the [API](docs/API.md#rooms).

## Checks

Run `npm run lint`, `npm run build`, `npm run test:unit`, and `node --test tests/booking-rules.test.mjs` from the repository root.

Copy `backend/.env.test.example` to `backend/.env.test` and set its URL to the dedicated `campus_booking_test` database. A new Compose volume creates that database on first start. Then run from `backend` in PowerShell.

```powershell
$env:TEST_DATABASE_URL = (Get-Content .env.test | Where-Object { $_.StartsWith('TEST_DATABASE_URL=') }).Substring(18)
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npm run db:deploy
npm run test:e2e
Remove-Item Env:DATABASE_URL, Env:TEST_DATABASE_URL
```

The HTTP tests reset records in the test database and verify restart persistence and concurrent booking protection. The root booking rules tests use the campus clock (UTC+07:00). For HTTP examples, set the base URL in `backend/requests.http`.

The GitHub Actions workflow runs the same tests with its own PostgreSQL service. Keep actual database credentials, seed passwords and the JWT signing secret in local environment files or the deployment environment.

See the [test plan](docs/TEST_PLAN.md) for the isolated scale and outage demonstration and the [security checklist](docs/SECURITY_CHECKLIST.md) for findings.

## Project map

| Path | Purpose |
| --- | --- |
| `src/api/` | Shared REST client, response and error mapping |
| `src/stores/` | Sign-in state, rooms, bookings, timetable and booking draft |
| `src/router/`, `src/views/`, `src/components/` | Navigation, screens and reusable UI |
| `backend/src/` | NestJS controllers, validation and booking rules |
| `backend/prisma/` | PostgreSQL schema, migrations and seed |
| `tests/`, `backend/tests/` | Vue components, booking rules, HTTP integration and transparency checks |

[Specification](docs/SPEC.md) · [Wireframes](docs/wireframes/README.md) · [API contract](docs/API.md) · [ERD](docs/ERD.md) · [Frontend review](docs/REVIEW.md) · [Practice walkthrough](MILESTONES.md)
