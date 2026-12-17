# Check 6 test plan

Run `npm run lint`, `npm run build`, `npm run test:unit`, and `node --test tests/booking-rules.test.mjs` from the repository root. From `backend/`, run `npm run generate`, migrate the dedicated `campus_booking_test` database, then run `npm run test:e2e` with its `TEST_DATABASE_URL`. The suite refuses to reset any PostgreSQL database with a different name.

| SRS criteria | Test or demonstration |
| --- | --- |
| AC1, AC16 | Registers a campus user, verifies a bcrypt hash, signs in, and rejects missing or expired credentials and the wrong role. The owner test rejects another user's booking ID with 404. |
| AC2–AC4 | Room and user CRUD tests cover active rooms. The list-filter test covers availability; the booking CRUD test checks creation and confirmation. |
| AC5–AC7 | Booking-time tests cover invalid ranges and the two-hour maximum. The booking form tests validation before sending. The API suite checks overlapping and adjacent requests, including two instances. |
| AC8–AC12 | HTTP coverage includes cancellation and reuse, ownership, admin room management, room deactivation, restart persistence, and the exclusion constraint. The Vue component checks cancel availability by status. |
| AC13–AC15 | The API filter test covers room search and capacity, personal and admin filters, pagination boundaries, and invalid parameters. Booking CRUD tests cover edits and conflicting times. |
| AC17–AC18 | Fake-clock HTTP cases cover the handover window, return, early slot release, and the overdue restriction. |
| AC19 | Run the scale, cross-instance, and database-outage demonstration below. |

## Transparency demonstration

Use an isolated Docker Compose project named `campus-booking-check6` with a separate PostgreSQL port and `POSTGRES_DB=campus_booking_scale`. Configure the normal database and seed variables plus `DOTENV_CONFIG_PATH` pointing to the isolated Compose environment file. Set `DATABASE_URL` to the scale database for the following commands.

```text
docker compose -p campus-booking-check6 --env-file <isolated-env-file> up -d --wait
npm run db:deploy
npm run db:seed
npm run db:seed:scale
npm run check:transparency
```

The script starts two API processes, logs in against the first, and uses its JWT against the second. It times the three list endpoints with 50 rows per page. It races two identical bookings and requires a 201 and a 409. It then stops the isolated database during a booking transaction, verifies a JSON error, restarts the database, checks the failed request saved no booking, and retries successfully.

The demo verifies API replication readiness and scale measurements. Database replication, automatic failover, and a backup restore drill remain outside this demonstration.
