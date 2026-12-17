# M2 / Check 3 backend traceability

| SRS area | Check 3 evidence |
| --- | --- |
| FR-03, FR-04, FR-10, BR-04, BR-10 | `rooms/rooms.service.ts` lists active rooms, checks availability and preserves reservations when a room is deactivated. The HTTP suite checks room CRUD and the inactive-room rule. |
| FR-06–FR-09, FR-12, FR-14, BR-02–BR-03, BR-05–BR-09, BR-11 | `bookings/bookings.service.ts` validates the time range, checks ownership, confirms available slots, rejects overlap and retains cancelled records. HTTP tests cover adjacent slots, concurrent overlap, owner-only edits and cancellation. |
| FR-17–FR-19, BR-12–BR-14 | `bookings/booking-rules.ts` and `bookings/bookings.service.ts` implement the key window, return, and overdue blocking. The HTTP suite controls time with `Clock`, verifies key timestamps, and checks early release. |
| §7.1, §7.5, §10 | `common/errors.ts` provides the global whitelist and JSON errors. `docs/API.md` and `backend/requests.http` document the API. HTTP tests cover 200, 201, 204, 400, 401, 403, 404 and 409. |
| §8 and M2 data | `backend/prisma/schema.prisma`, the init migration and seed use User, Room and Booking. PostgreSQL tests start two separate app instances for the overlap test and verify restart persistence and the database exclusion constraint. |
| FR-01, FR-02, BR-01 and authenticated FR-16 | Planned for Check 5. This checkpoint selects local demo users by request header to exercise ownership and role rules. The demo header does not establish an authenticated user's identity. |
| FR-13, frontend integration and full MVP acceptance | Follow later checkpoints. This table records backend checkpoint coverage. Full user-story acceptance and load testing are separate. |

Implementation paths without a prefix in the table are relative to `backend/src/`.

## Check 4 integration

| SRS area | Implementation and verification |
| --- | --- |
| FR-03–FR-06, FR-09, FR-11, FR-17–FR-19 | Vue reads rooms, private booking lists and busy slots, and sends booking and key updates through `src/api/index.ts`. The browser sends requests to `VITE_API_URL`. |
| §7.5, T-01, T-02, TC-28 | The centralized client handles API errors and transport failures. The HTTP suite checks CORS for listed and unlisted origins. |
| §8, TC-29, restart persistence | `backend/prisma` contains schema, migrations and the seed. The PostgreSQL suite verifies restart persistence and concurrent overlap handling. |
| BR-07, TC-12 | Booking ownership checks remain in the services. The HTTP schedule test checks that other users receive only room IDs and occupied time ranges. |
| FR-01, FR-02, BR-01, authenticated FR-16 | Check 5 scope. Check 4 keeps the loopback-only seeded profile selector. |

## Check 5 authentication

| SRS area | Implementation and verification |
| --- | --- |
| FR-01, FR-02, BR-01, TC-01, TC-02 | Registration and login return a signed JWT. The PostgreSQL test verifies that the stored credential is a bcrypt hash. |
| BR-07, TC-12, TC-15, TC-21, TC-24 | The bearer guard verifies tokens. Service checks enforce roles and ownership, including both key actions and admin statistics. |
| FR-16 | Vue Router uses the Pinia authentication state. The shared API client attaches the bearer token. |

## Check 6 verification

| SRS area | Evidence |
| --- | --- |
| FR-15, AC13–AC14, TC-17–TC-18 | API applies search and filters before pagination. The Vue lists send URL query parameters via the shared API client. HTTP and Vue component tests cover limits, empty pages, navigation and filter state. |
| TC-22–TC-23 | Vitest covers rejecting an invalid booking duration and offering cancellation only for an eligible booking. |
| T-01–T-08, TC-28–TC-32 | The test plan describes the isolated scale, two-process concurrency and PostgreSQL interruption demonstration. The checkpoint log records measured timings and recovery results. |
