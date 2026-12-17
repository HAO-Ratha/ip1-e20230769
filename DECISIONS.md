# Decisions

- **Audit finding** — Treat Check 1 as the first open implementation checkpoint based on SRS §14 and the absence of Campus-Booking application files or checkpoint evidence.
- **Human confirmation** — The user confirmed Week 2 domain approval on 2026-12-01. The private course repository and teacher access still need confirmation.
- **Proposed for review** — Use Vue 3, TypeScript, and Vite with typed local fixtures for the Check 1 static screens. Introduce Router and reactive Pinia stores at Check 2.
- **Pending human decision** — Confirm the approved course repository destination before collecting fresh-clone evidence for Check 1. The current Git root belongs to the parent course workspace.
- **Open SRS questions** — Resolve admin visibility of inactive rooms, overdue-key room access and adjacent handover, overdue rules for editing, and campus timezone before implementing the affected behavior.
- **Check 3 frontend** — Keep the existing browser mock while using SRS booking statuses and operation-specific transitions. Derive overdue from an issued key and the scheduled end time. The mock uses browser-local times and the chosen demo role. The production timezone, JWT, and backend authorization still need their scheduled integration work.
- **Check 3 verification** — Use fixed timestamps to verify validation, overlaps and adjacency, handover boundaries, cancellation, early return, and overdue unblock. The results cover the browser mock rules. NestJS HTTP coverage is pending.
- **Phone layout and assets** — Use the existing section links below the header at narrow widths and stack booking records for easy reading. Map eight unlabeled local illustrations by mock room ID and use an initial for IDs without an assigned illustration.
- **Proposed for review** — Use `src/frontend` for Vue, `src/backend` for the Check 3 NestJS API, and `src/db` for the Check 4 Prisma schema, migrations, and seed. Vue calls NestJS over HTTP. NestJS owns booking rules and database access. The proposal requires review of the SRS paths `src/api/`, `backend/requests.http`, and `backend/.env.test` before the move.
- **Check 1 review** — Use the SRS §14 checklist requested by the user. Keep the ten stories and endpoint guard rules in `docs/SPEC.md`. Use the existing Vue demo for the four screen layouts in `docs/wireframes/`.
- **Check 1 verification** — Create a disposable local Git snapshot to test a clean clone while the course repository is pending. The release tag belongs on the reviewed commit in the confirmed course repository.
- **Documentation tracking** — At the user's request, keep `docs/SPEC.md` and `docs/wireframes/` eligible for Git and ignore the rest of `docs/`.
- **Course repository** — Use `HAO-Ratha/ip1-e20230769` and prepare the Check 1 release on `develop`. Publish after the repository meets the SRS visibility requirement or the supervisor approves an exception. Changes to `main` require separate authorization.
- **Check 1 publication** — The user explicitly directed publication to the public course repository and authorized `main`. Supervisor acceptance of public visibility remains pending.
- **SPEC wireframes** — Embed the four supplied screenshots before Roles in `docs/SPEC.md`. Store the published copies in `resource/Web-page/` with the `.png` extension that matches their file format.
- **Proposal audit** — The supplied checklist is labeled M0 Proposal in the course milestone document. Evaluate it as a separate rubric alongside SRS §14 Check 1. Retain SRS requirements while proposal scope categories and the stretch feature are documented.
- **M0 proposal** — Use the course checklist to structure `docs/PROPOSAL.md`, with a separate explain-back in `MILESTONES.md`. Use the SRS advanced feature as the named stretch feature and keep recurring reservations and notifications in future scope. The user authorized publication to `main` as M0.
- **Proposal data model** — Use an inline Mermaid ER diagram for the three SRS entities. Every booking references a user and a room. Each of those records can have zero or more bookings.
- **Check 2 frontend** — Use one local JSON fixture request for rooms and bookings, and keep successful changes in the shared mock service and Pinia state for the browser session. Show load failures with retry controls on the booking and room screens.
- **Check 2 booking and navigation** — Let users select both start and end times and show the SRS messages on the relevant field. Show occupied results as unavailable, provide a room detail route by ID, and use a dedicated 404 view.
- **Stitch frontend alignment** — Use the supplied wireframes for page layouts, the top and bottom navigation, and the room-first wizard. Keep the dashboard's time-first quick search as an alternate entry to the same booking draft. Preserve sign-in, overlap validation, cancellation, and administrator key rules.
- **Stitch background and booking actions** — Use a locally generated campus photo because the export's photo requires Google sign-in. Keep ended bookings visible in a Past tab when they have no completed or cancelled status. The wireframe's Modify action remains a booking-edit decision under US-05 and BR-11.
- **Admin navigation** — Give Bookings & Keys the third primary slot for administrators because it serves booking management and key handover under FR-11, FR-17, and FR-18. Keep Reports and the admin's personal bookings in the account menu under the SPEC's role permissions.

## 2026-12-15 · M2 / Check 3 backend

- Run one NestJS API in memory by default and offer PostgreSQL as a storage mode to cover the supplied M2 checklist.
- Keep the reservation's required user and room foreign keys and preserve history when profiles or rooms are deactivated or bookings are cancelled.
- Serialize demo writes in memory and use a PostgreSQL transaction-scoped advisory lock plus a database exclusion constraint in persistent mode. Adjacent bookings are valid because their time ranges are half-open.
- Use the explicit BR-11 list of edit rules. For BR-14, an overdue key blocks new bookings by its holder. The room remains governed by scheduled overlap until the physical-access policy is confirmed.
- Use a fixture identity header on a loopback server while JWT and password authentication await Check 5.

## Check 4 database and frontend integration

- Follow the user's checkpoint decision. Ship the Prisma and Vue integration as Check 4 and hold authentication for Check 5 after review.
- Use PostgreSQL for normal app startup. Keep the memory implementation available explicitly for Check 3 compatibility and repeatable HTTP tests.
- Preserve the time-based room views using a bounded schedule endpoint that provides room IDs and busy ranges. Booking titles and organizers stay in the existing own-bookings and administrator endpoints.
- Preserve existing timestamp values by renaming database columns in a new migration. Prisma and the JSON API retain camelCase property names.
- Use the campus UTC+07:00 calendar in the frontend, matching the backend date filter and storing instants in UTC.

## Check 5 authentication

- Keep HS256 bearer JWTs in browser memory with a 30-minute expiry. The API checks the current account and role at request time. Sign-out discards the browser token.
- Keep the password hash column nullable during migration so Check 4 fixtures and history remain intact. A profile without a hash cannot sign in. The seed fills missing fixture hashes without resetting existing credentials.
- Use the existing service-level role and ownership checks after the global JWT guard. Include the administrator statistics route in the guard verification.
- Keep M4 feature-complete sign-off open at the Check 5 review gate.

## Check 6 search and verification

- Apply availability, capacity, room, date, status and overdue filters before paginating. Keep list options in the route query and reset the page when a filter changes.
- Keep HTTP tests in the existing Node and Supertest suite. Vitest covers Vue behavior. CI makes the test-database URL mandatory for the HTTP test command.
- Isolate the scale seed and outage demonstration from the development database. Verify failure by interrupting a booking blocked on the existing database write lock, then check availability before retrying.
- Keep the room list visible when the separate availability request fails. Mark availability as unknown until schedule data arrives.

## Check 7 final review

- The user selected US-05 for test-first work. The failing-test commit precedes the edit form and API client changes.
- Preserve the existing BR-11 edit policy. The SPEC keeps the overdue-key interpretation open for review.
- Mark only verified stories Done. US-07 remains Not done because room administration currently requires direct API calls.
