# Check 1 — frontend demo and specification

- [x] Week 2 domain approval confirmed by the user on 2026-12-01.
- [x] The user requested the SRS §14 Check 1 deliverables on 2026-12-10.
- [x] Record all ten user stories, acceptance criteria, two roles, and the API guard table in `docs/SPEC.md`.
- [x] Provide four wireframes in `docs/wireframes/` and verify the four corresponding Vue demo screens.
- [x] Install dependencies from the lockfile and start Vite in a fresh clone of a disposable project snapshot. Verify Login, Rooms, Book a Room, and My Bookings in Chrome at 360 px and 1440 px.
- [x] Keep the first entries and add current evidence in `AI_LOG.md` and `DECISIONS.md`.
- [x] Verify Git includes `docs/SPEC.md`, `docs/wireframes/`, and `docs/PROPOSAL.md`.
- [x] The user selected `HAO-Ratha/ip1-e20230769` as the course repository and requested publication of Check 1 on the configured development branch.
- [ ] Confirm teacher access and course acceptance of the public repository. The user authorized the public push.
- [ ] Repeat the fresh-clone check from the published course branch and review the checkpoint with the supervisor.
- [x] Publish the Check 1 commit `314f54a` and `check-1` tag to the course repository.
- [x] Show four desktop and mobile screenshots inline at the top of the SPEC. Verify all four image paths.

Check 1 uses the existing typed frontend fixtures. Browser checks cover the demo and its navigation. MVP acceptance remains tracked separately in `docs/TRACEABILITY.csv`. See `AI_LOG.md` for commands and results. Explain-back files are `docs/SPEC.md`, `src/router/index.ts`, and `src/views/BookRoomView.vue`.

### M0 proposal

- [x] Add `docs/PROPOSAL.md` with the two-sentence problem, target users, two roles, and must-have and nice-to-have scope.
- [x] Include the ten SRS stories, acceptance criteria for US-01 through US-03, and the User, Room, and Booking entities with attributes and relationships.
- [x] Render the proposal ER diagram and verify the three entities, both foreign keys, and the relationship labels.
- [x] Name search, filtering, and pagination as the chosen stretch feature, following SRS v1.1 §5.4.
- [x] Record the M0 explain-back about removing manual booking approval in `MILESTONES.md`.
- [ ] Compare the proposal against the official Appendix A template when available. The supplied M0 checklist guided the draft.

## Check 2 — M1 frontend prototype

- [x] Check the four desktop and mobile wireframes in `docs/SPEC.md`.
- [x] Run ESLint, the strict TypeScript/Vite production build, and the mock booking unit tests.
- [x] Verify `/rooms`, `/rooms/:id`, `/bookings`, and the 404 page in Chrome. The router provides separate booking, demo sign-in, dashboard, admin, and report routes.
- [x] Read room and booking fixtures through the local JSON mock. Verify loading, empty, error, and retry states.
- [x] Verify `v-model` date and time inputs and field-level SRS time messages. Create and cancel a booking without reloading.
- [x] Verify mock administrator key issue and return and immediate availability after return.
- [x] Document the component review in `docs/REVIEW.md` and the M1 state explain-back in `MILESTONES.md`.

Explain-back files are `src/router/index.ts`, `src/stores/bookings.ts`, and `src/views/BookRoomView.vue`.

### Stitch wireframe alignment

- [x] Match the supplied Stitch layouts for Sign in, Rooms, Book a Room, and My Bookings. Use desktop top navigation and a fixed mobile navigation bar.
- [x] Verify the four screens and booking flow at 360 px, 768 px, and 1440 px. Verify the dashboard search, 404, and mobile administrator key actions.
- [x] Run ESLint, the production build, and the seven mock booking tests.
- [x] Verify Bookings & Keys as the admin's primary tab, with Reports and personal bookings in the account menu. Verify the campus navigation and admin route guards at 360 px and 1440 px.
- [ ] Review the booking-edit rules in US-05 and BR-11 for the wireframe's Modify action.

## Check 3 — frontend work

- [x] User directed work to advance past Check 2. The production build was verified locally. The Check 2 review document, dedicated room-detail route, and 404 page were not present in the inspected worktree.
- [x] Replace the approval queue with mock automatic confirmation and an admin bookings and keys screen.
- [x] Verify booking rules with six fixed-clock cases and compile the production frontend.
- [ ] Complete a full browser flow. Vite served the frontend routes, but the headless Chrome smoke did not complete.
- [ ] Complete the Check 3 API contract, request examples, and NestJS modules with DTO whitelist and HTTP status tests.
- [ ] Review the milestone before authorizing a tag or push.

Commands and outcomes are recorded in `AI_LOG.md`. Explain-back files are `src/services/bookingRules.ts`, `src/stores/bookings.ts`, and `src/views/AdminBookingsView.vue`.

### Phone layout and room illustrations

- [x] Verify six signed-in routes at 360 px, 390 px, and 1440 px in Chrome with no page-level horizontal overflow.
- [x] Confirm eight distinct room illustrations load on the Rooms page at each width.
- [x] Submit a room search at 360 px and verify result thumbnails load without page-level overflow.

The timeline retains its own horizontal scrolling. For the phone layout changes, review `src/components/RoomPhoto.vue`, `src/components/AppSidebar.vue`, and `src/views/MyBookingsView.vue`.

### Check 3 architecture review

- [x] Review the proposed `src/frontend`, `src/backend`, and `src/db` layout against the current Vue app and SRS v1.1.
- [x] Verify the existing Vue type check and six mock booking tests.
- [ ] Review the proposed path changes with the supervisor before reorganizing the source. SRS §§9, 11.3, 12.3, and 14 name paths that the proposal would relocate.

## Check 3 / M2 backend API

- [x] Document endpoints, success and error payloads, fixtures and examples in `docs/API.md` and `backend/requests.http`.
- [x] Document User, Room and Booking, their foreign keys and the one-to-many design in `docs/ERD.md` and `MILESTONES.md`.
- [x] Implement NestJS 11 rooms, bookings and users modules and validated CRUD. Room and user DELETE deactivate records, and booking DELETE cancels while retaining history.
- [x] Verify the HTTP status codes and the global whitelisted DTO validation with uniform error JSON.
- [x] Test overlap, adjacent slots, key issue window, early return and overdue rules in memory and on PostgreSQL using a fixed clock.
- [x] Start Docker PostgreSQL, apply the migration to development and test databases, and verify the development seed has 3 users, 3 rooms and 4 bookings.
- [x] Verify two PostgreSQL API instances reject simultaneous overlap, the database independently rejects a conflicting insert, and a booking survives API restart.
- [ ] Compare the API document with the standalone Appendix B template when it is available. The current document uses SRS v1.1 §10.

Final backend evidence is 13 passing HTTP tests and a successful TypeScript build. To explain the implementation, use `backend/src/bookings/booking-rules.ts`, `backend/src/bookings/bookings.service.ts`, and `backend/prisma/schema.prisma`.

## Check 4 database and frontend integration

- [x] Use Prisma and PostgreSQL by default. Migrate User, Room, and Booking, including the `key_issued_at` and `returned_at` columns, and run the seed.
- [x] Verify a persisted reservation after API restart and concurrent overlap protection on the dedicated test database.
- [x] Replace the browser fixtures with one `src/api/` client configured by `VITE_API_URL`. Display JSON API messages and a readable connection error.
- [x] Configure the loopback API, allowed CORS origins, and database connection through environment variables. Document setup and dedicated test configuration in the README and environment examples.
- [x] Verify the API in memory and PostgreSQL. The final run passed 17 HTTP tests. Frontend lint, build and all seven booking-rule tests passed.
- [x] Verify Chrome booking creation, My Bookings after reload, the demo administrator route guard and key return, and the API connection error with a successful retry.
- [ ] Hold Check 4 review and present the three-minute practice demo.

Check 5 covers registration, password hashing, JWT authentication, and the corresponding security checklist and token-storage explanation. Check 4 exercises roles through the seeded local demo profiles.

Explain-back files are `src/api/index.ts`, `backend/src/data/store.ts`, and `backend/prisma/schema.prisma`.

## Check 5 authentication

- [x] Migrate `password_hash` and seed campus and administrator credentials from environment variables.
- [x] Issue expiring JWTs for registration and login. Omit hashes from all profile responses.
- [x] Require a verified bearer token. Verify 401, 403, and ownership 404 behavior, including issue key and return key.
- [x] Verify Vue registration, sign-in, sign-out, and protected navigation in Chrome.
- [x] Pass frontend lint, production build, 7 booking-rule tests, and 21 API tests in memory and on the dedicated PostgreSQL database.
- [ ] Human review. Full M4 story acceptance, the search/filter/pagination stretch, and Swagger remain open.

Review found five high-severity npm audit entries in the Prisma dependency chain. They remain open. The official week 9 checklist template was unavailable in the project files. The Check 5 verification covered the SRS authentication and authorization requirements.

Explain-back files are `backend/src/auth/auth.ts`, `backend/src/bookings/bookings.service.ts`, and `src/stores/auth.ts`.

## Check 6 search and verification

- [x] Room search and availability, personal booking status, and admin room/date/status/overdue filters run before pagination. Vue preserves the current query in the URL.
- [x] Dedicated PostgreSQL HTTP tests verify booking and overlap, return-key behavior, 401/403 and ownership 404, pagination boundaries and two-instance concurrency. All 23 tests passed across memory and PostgreSQL.
- [x] Five Vitest tests verify Vue list controls, URL filter/page state, booking form duration validation, and conditional cancellation.
- [x] Frontend lint, production build, and seven booking-rule tests passed. Chrome verified navigation and filters on the three paginated screens.
- [x] The scale seed wrote 1,000 rooms and 10,000 bookings. Final list timings were 193 ms for rooms, 201 ms for personal bookings, and 164 ms for admin bookings with 50 rows per page.
- [x] Two API processes shared a JWT and returned one 201 and one 409 on simultaneous overlap. Interrupting an active booking transaction returned a JSON 500. After restart the slot was free and retry returned 201.
- [x] Added the test plan, security checklist and GitHub Actions workflow. The hosted workflow run is pending publication.
- [ ] Human review.

Explain-back files are `src/utils/usePagedList.ts`, `backend/tests/api.test.mjs`, and `backend/tests/check6-demo.mjs`.

### Rooms catalogue follow-up

- The local API returned 200 and three active rooms. A plain HTML template hid the catalogue and filters. Removed the wrapper and added a Vue regression test for visible cards when availability fails.

## Check 7 final review

- [x] Mark all ten stories in SPEC. Nine are Done. US-07 remains Not done because the admin room-management screen is missing.
- [x] Update the README with setup, seeded accounts, walkthrough, test commands, and the room wireframe.
- [x] Clone the implementation commit locally, install from both lockfiles, and rerun lint, the production build, 9 Vue tests, 7 booking-rule tests, and 23 API tests across memory and dedicated PostgreSQL. All 39 tests passed with none skipped.
- [x] Preserve the US-05 failing test in commit `d3b2fa0`, before the implementation in `48db426`. Chrome verified that an overlapping edit preserves the draft and that a corrected edit saves its title and time in PostgreSQL.
- [x] Restore an isolated PostgreSQL dump and compare booking counts. Source and restore each contained 10,008 bookings.
- [x] Search reachable Git history for common key and token signatures. No matches were found. Only placeholder environment examples appear in history.
- [ ] Human review and the student-only practice exercise.

Explain-back files are `tests/edit-booking.test.ts`, `src/views/MyBookingsView.vue`, and `backend/src/bookings/bookings.service.ts`.
