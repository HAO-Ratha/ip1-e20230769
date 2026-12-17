# AI log

## Pre-implementation audit

The request was to inspect the project against SRS v1.1, identify the open checkpoint, and plan the next checkpoint for human approval. The audit retained a Check 1 proposal and deferred backend, live authentication, and reactive mock behavior to the SRS milestones that call for them.

| Commands used | Observed result |
| --- | --- |
| `Get-Content AGENTS.md`, `Get-Content .agents/skills/campus-booking/SKILL.md`, `Get-Content START_CODEX.md`, `Get-Content docs/MASTER_PLAN.md`, `Get-Content docs/TRACEABILITY.csv`, and `Get-Content docs/SRS.txt -Encoding utf8` | Reviewed project rules, gates, and requirements. |
| `rg --files --hidden -g '!.git/**'`, `git status --short --branch --untracked-files=all -- .`, `git rev-parse --show-toplevel`, `git ls-files -- .`, `git log -1 --format='%h %s'`, `git tag --list`, and `git -C .. ls-tree --name-only HEAD` | `week03` at `672c6d8` has no tags. The parent course repository tracks the Campus Events project. Campus-Booking had only untracked planning files before this audit record. |
| `Import-Csv docs/TRACEABILITY.csv`, PowerShell regex extraction from `Get-Content docs/SRS.txt -Raw -Encoding utf8`, and `Compare-Object $ids $matrix` | 102 matrix rows matched 102 distinct SRS IDs. All rows were `NOT RUN` and had empty evidence fields. |
| `node --version` and `npm.cmd --version` | Local Node `v25.9.0` and npm `11.12.1`. Dependencies and runtime compatibility remain unverified. |

No project install, build, or tests ran during the audit.

## Check1 :Week 2 approval update

On 2026-12-01, the user confirmed Week 2 approval. The private course repository, teacher access, and Check 1 authorization remain pending. `Get-Content CHECK.md`, `Get-Content AI_LOG.md`, `Get-Content DECISIONS.md`, and `git status --short --branch --untracked-files=all -- .` confirmed the existing audit records and working-tree status before the update.

## Check 3 :frontend work

The user directed work to advance past Check 2 and start on the frontend. The existing Vue shell, routes, stores, and booking journey were reused. The approval queue was replaced with automatic confirmation and mock admin key actions to align with SRS v1.1. The API contract and in-memory NestJS backend remain open Check 3 deliverables.

| Command | Outcome |
| --- | --- |
| `git status --short --branch`, `rg --files -g '!package-lock.json'`, and `Get-Content docs/SRS.txt -Encoding utf8` | Found the existing Vue application in the untracked project folder. The parent Git repository is still on `week03`. |
| `npm.cmd install --no-audit --no-fund --fetch-retries=0` | Default sandbox attempt hit registry `EACCES`. Approved retry installed 55 packages and generated the lockfile. npm reported that the existing Lucide package is deprecated. |
| `npm.cmd run build` | Passed TypeScript checks and the Vite production build. |
| `node --test tests/booking-rules.test.mjs` | Six passed, zero failed, zero skipped. This verifies the frontend mock rules with fixed timestamps. |
| `npm.cmd run dev -- --host 127.0.0.1 --port 5177 --strictPort` and `Invoke-WebRequest` against `/` and `/admin/bookings` | Vite started and both requests returned 200. The requests verified route serving. |
| Inline Chrome DevTools smoke driven by `node --input-type=module` | Exited during the first sign-in wait with unsettled top-level await. Interactive browser coverage remains unverified. |
| `git check-ignore node_modules dist` | Both generated directories are ignored by Git. |

## Phone layout and room illustrations

The user requested better phone layouts and an image from the room resource directory for each room. A temporary System.Drawing contact sheet showed unlabeled artwork and portraits. Eight illustrations were assigned to the room fixtures and reused across the catalogue, schedule, and booking results. The contact sheet was removed after inspection.

| Command | Outcome |
| --- | --- |
| `npm.cmd run build` | Passed type checking and the production build. Vite emitted eight room image assets. |
| `node --test tests/booking-rules.test.mjs` | Six passed, zero failed, zero skipped. |
| `npm.cmd install --prefix (Join-Path $env:TEMP 'campus-booking-viewport') playwright-core --no-audit --no-fund --fetch-retries=0` | Installed a temporary browser driver outside the project with approval. |
| Inline Playwright/Chrome check driven by `node --input-type=module` against `http://127.0.0.1:5173` | Initial navigation timed out. The approved retry verified the dashboard, Rooms, Book a Room, My Bookings, Bookings & Keys, and Reports at 360 px, 390 px, and 1440 px. No page-level overflow was detected and all eight distinct catalogue images loaded at each width. |
| Follow-up Playwright/Chrome run at 360 px | The room search returned selectable results with an image loaded and no page-level overflow. |

## Check 3 architecture review

On 2026-12-10, reviewed the proposed three folders under `src/`. The review found the Vue frontend and its in-browser mock API. NestJS and Prisma are planned for Checks 3 and 4 respectively. The proposed folders fit the SRS responsibilities, and the explicit course paths need review before a move. The source layout is still the baseline for the checks below.

| Command or reference | Observed result |
| --- | --- |
| `Get-Content` on `AGENTS.md`, the campus-booking skill, `docs/SRS.txt`, `docs/MASTER_PLAN.md`, and `docs/TRACEABILITY.csv` | Reviewed the three-layer architecture, checkpoint order, and the paths `src/api/`, `backend/requests.http`, and `backend/.env.test`. |
| `git rev-parse --show-toplevel` and `git status --short --branch -- .` | Git uses the parent course repository on branch `week06`. Campus-Booking appears untracked in that repository. |
| `rg --files` and `Get-Content` on the Vue entry, build configuration, mock API, stores, and tests | Identified the frontend entry path, aliases, TypeScript include patterns, room image imports, and mock test import that would need retargeting. |
| [Prisma Config reference](https://docs.prisma.io/docs/orm/reference/prisma-config-reference) | Confirmed that Prisma supports a custom schema location and migration and seed configuration. |
| `npm.cmd run typecheck` | Passed with exit code 0. |
| `node --test tests/booking-rules.test.mjs` | Six passed, zero failed, zero skipped. |

## Check 1 specification, wireframes, and clean-clone evidence

On 2026-12-10, the user requested the Check 1 items from SRS §14. Added the ten MVP stories and their criteria, two roles, and the 16-endpoint guard table. Created wireframes for Login, Rooms, Book a Room, and My Bookings. Reused the current Vue demo and its sample data for the required screen checks.

| Command or check | Observed result |
| --- | --- |
| `Get-Content` and `rg` on the engineering rules, `docs/Mile-stone.md`, `docs/SRS.txt`, `docs/MASTER_PLAN.md`, and the Vue routes and views | Matched the requested checklist to SRS §14 Check 1. The course milestone checklist uses different tags and dates. |
| PowerShell `Select-String` and `Compare-Object` on `docs/SPEC.md` and `docs/SRS.txt` | All ten specified story IDs and all 16 guard endpoints matched the source. Checked four wireframe headings and aligned boxes. |
| `git rev-parse --show-toplevel`, `git status --short --branch -- .`, `git ls-tree -d HEAD -- .`, and `git tag --list check-1` | Campus-Booking is untracked under the parent `IP-GIC-2026` repository on `week06`. The parent HEAD has no Campus Booking project tree and there is no `check-1` tag. |
| `git init`, `git add --all`, a temporary `git commit`, and `git clone --no-local` | Created and cloned a disposable snapshot outside the worktree. The clean clone had no `node_modules`. The snapshot used a local verification identity. |
| `npm.cmd ci --offline --no-audit --no-fund` in the clone | Installed 55 packages from the lockfile using the local npm cache. npm reported that the existing Lucide package is deprecated. |
| `npm.cmd run dev -- --host 127.0.0.1 --port 5179 --strictPort` and `npm.cmd run build` in the clone | Windows sandbox permissions initially blocked esbuild from resolving the Vite config. With the approved retry, Vite served the app and the build passed. |
| Disposable Chrome DevTools probe executed with `node` against `http://127.0.0.1:5179` | The first run expected a booking that belongs to a different user. After correcting the probe to check the seeded bookings belonging to Pisey and the absence of the other user's booking, all four screens passed at 360 px and 1440 px. The checks confirmed initial login redirect, loaded room images, booking controls, personal booking rows, and no page-level horizontal overflow or uncaught browser exceptions. |
| `node --test tests/booking-rules.test.mjs` in the clone | Six passed, zero failed, zero skipped. These are mock business-rule tests. |
| `git ls-files` and Node file comparison | The 88 source, test, dependency, and asset files checked in the clone matched the worktree after normalizing Git checkout line endings in text files. |

Fresh-clone evidence covers the local snapshot. The approved private course repository, teacher access, and checkpoint review are pending. This leaves the course clone and `check-1` tag open.

### Git tracking for documentation

Added the requested documentation exceptions to `.gitignore`. `git check-ignore -q -- <path>` confirmed the rule for existing files and sample nested paths. `git ls-files --others --exclude-standard -- docs` listed `docs/SPEC.md` and `docs/wireframes/README.md`.

### Check 1 course repository preparation

The user selected `HAO-Ratha/ip1-e20230769` for this project and requested publication of the Check 1 package. The course clone's existing `main` is the base of `develop`.

| Command or check | Observed result |
| --- | --- |
| `git ls-remote --heads --tags origin` and GitHub's repository API | The course remote had `main` at `121a5ce` and GitHub reported public visibility during preflight. The SRS specifies a private course repository. |
| `git switch --no-track -c develop origin/main` and copy based on `git ls-files` | Prepared `develop` and copied 96 eligible files from the existing Campus Booking worktree, honoring its ignore rules. |
| `npm.cmd ci --offline --no-audit --no-fund` and `npm.cmd run build` in the course clone | Installed 55 packages from the lockfile and built the app successfully. |
| `node --test tests/booking-rules.test.mjs` in the course clone | Six passed, zero failed, zero skipped. |
| `git diff --cached --check`, `git ls-files -- docs`, and staged credential-pattern scan | No whitespace errors or known credential patterns were found. The staged documents under `docs/` were the SPEC and wireframes. |

### Check 1 screenshot update

On 2026-12-11, the user requested that the SPEC show the four screenshots supplied in `resource/Web-page/` and asked to publish the documentation update to `main`. The previous public push put `314f54a` on `develop` and `main` with the `check-1` tag, as the user authorized.

| Command or check | Observed result |
| --- | --- |
| `git fetch origin` and `git rev-list --left-right --count HEAD...origin/main` and `HEAD...origin/develop` | The course worktree and both remote branches started at `314f54a`. |
| `Copy-Item`, System.Drawing image format check, `Get-FileHash`, and `Move-Item` | The four supplied `.jpg` names contained PNG data. The published copies use `.png` and retain the original bytes. |
| `node --input-type=module` and `git diff --check` | Verified all four embedded paths, matching image bytes, the section anchor, and all ten story headings. The whitespace check passed. |

The user clarified that the screenshots should be visible directly in the SPEC. Moved the four inline images before Roles in both local copies. `node --input-type=module` verified the four image paths and ten story headings in each copy. `git diff --check` passed in both repositories.

### M0 proposal checklist audit

Reviewed the user's seven criteria against the local `docs/Mile-stone.md`, `docs/SRS.txt`, `docs/MASTER_PLAN.md`, and the course copy of `docs/SPEC.md`. `rg`, `Get-Content`, and `git ls-tree -r --name-only origin/main` confirmed ten documented stories, two roles, and the absence of `PROPOSAL.md` and `MILESTONES.md` in the inspected course tree. The workspace search did not find the Appendix A template. SRS §§3, 5.4, and 8 contain scope, the advanced feature, and entity evidence. The earlier frontend log records the removal of manual booking approval. This audit evaluated documentation criteria.

### M0 proposal preparation

Drafted `docs/PROPOSAL.md` from the user-supplied M0 checklist, the SRS, and the existing SPEC. Added the explain-back in `MILESTONES.md` and the Git exception for the proposal. PowerShell checks using `Get-Content`, `Compare-Object`, and `git ls-files --others --exclude-standard` verified two problem sentences, ten matching story IDs, three acceptance sections, three entities, the scope and stretch sections, and Git visibility for both files. `git diff --check` passed. `git fetch --tags origin` and `git rev-list --left-right --count` confirmed both course branches matched the starting commit for this documentation update. Appendix A formatting remains unverified.

### Proposal ER diagram

Added the SRS §8 data model to `docs/PROPOSAL.md` as an inline Mermaid diagram. Extracted the fenced block using `Get-Content` and rendered it in a temporary headless Chrome session using Mermaid. The generated SVG included User, Room, Booking, both foreign keys, and both relationship labels. `git fetch origin` and `git rev-list --left-right --count` confirmed the two remote branches matched the starting commit. `git diff --check` passed.

## Check 2 / M1 frontend prototype

Added the room detail and 404 routes, ESLint, the local JSON mock fixtures, and recoverable loading and error states. The booking form binds start and end times and attaches the SRS validation messages to the relevant fields. Booking and key operations continue to update the shared Pinia store. The component review and M1 explain-back are in `docs/REVIEW.md` and `MILESTONES.md`.

| Command or check | Observed result |
| --- | --- |
| `npm.cmd install --save-dev eslint@9 @eslint/js@9 eslint-plugin-vue@10 vue-eslint-parser@10 typescript-eslint@8 globals@16 --no-audit --no-fund --fetch-retries=0` followed by `npm.cmd install --save-dev eslint@10 @eslint/js@10 --no-audit --no-fund --fetch-retries=0` | Installed the Vue and TypeScript lint tooling. npm reported ESLint 9 deprecated, so the app uses ESLint 10. |
| `npm.cmd run lint` and `npm.cmd run build` | ESLint passed. Strict TypeScript checking and the Vite production build passed. |
| `node --test tests/booking-rules.test.mjs` | Seven passed, zero failed, zero skipped. Includes field metadata for the time validation errors and fixed-clock booking and key rules. |
| `npm.cmd run dev -- --host 127.0.0.1 --port 5183 --strictPort` and a temporary Playwright/Chrome smoke | Verified routes, loading, fixture failure and retry, empty states, time validation, unavailable rooms, no-reload booking and cancellation, the admin guard, and key issue and return at 360 px and 1440 px. The test fixed the browser clock for reproducible slots. |

The checkpoint uses SRS Check 2 for the frontend scope and includes the M1 lint and explain-back requirements. The tests above cover the local mock.

## Stitch frontend alignment

Reworked the four Vue screens from the supplied desktop and mobile Stitch exports. Implemented responsive top and bottom navigation, room cards and filters, the room-first booking steps, and personal booking cards with a cancellation dialog.

| Command or check | Observed result |
| --- | --- |
| `Get-Content`, `rg`, and `curl.exe` on the Stitch export and its background URL | Identified the layout, colors, and controls. The source photo URL returned Google sign-in HTML. Built-in image generation produced a substitute campus photo, saved locally as `resource/campus-background.jpg`. |
| `npm.cmd run lint`, `npm.cmd run build`, and `node --test tests/booking-rules.test.mjs` | Final lint and production build passed. Seven tests passed with zero failures and zero skips. |
| `npm.cmd run dev -- --host 127.0.0.1 --port 5184 --strictPort` and temporary Playwright/Chrome checks | The first browser passes found label and mobile overflow issues. After correction, Chrome passed at 360 px, 768 px, and 1440 px. Verified the four screens, room filters and detail links, time validation, booking without reload, cancellation, dashboard quick search, 404, sign-out, and mobile administrator key actions. |

Built-in image generation prompt

```text
Use case: photorealistic-natural. Asset type: fullscreen background photo for Campus Booking. Generate a wide landscape photograph of a contemporary university academic building, similar in composition to a daylight campus wireframe background: pale concrete and glass building at center-right, leafy trees to the left, low landscaped planting and pedestrian path in the foreground, pale blue sky and soft natural daylight. Ground-level wide-angle architectural campus photography, quiet and unobtrusive under a white UI wash. Full-bleed photograph only. No lettering, logo, watermark, prominently visible people, interface, or overlay.
```

### Role-specific navigation

Read the role and guard sections of `docs/SPEC.md` and SRS v1.1 §§4.2 and 5.3. Prioritized Bookings & Keys for administrators and kept their personal bookings and Reports in the account menu. `npm.cmd run lint` and `npm.cmd run build` passed. `node --test tests/booking-rules.test.mjs` passed all seven tests. A temporary Playwright/Chrome check against `npm.cmd run dev -- --host 127.0.0.1 --port 5185 --strictPort` passed for both roles at 360 px and 1440 px. It verified the primary links, the admin account destinations, and redirects for a campus user attempting the Keys and Reports routes.

## 2026-12-15 · M2 / Check 3 backend

- Asked to implement the M2 backend and Check 3 items, explain an entity relation, and tag Check 3. Kept the course project's NestJS 11 and SRS paths and preserved existing frontend edits.
- Implemented memory and PostgreSQL behind the same API, validated CRUD for three resources, documented the contract and ERD, and wrote fixed-clock Supertest cases.
- Ran `npm.cmd install`, `npm.cmd run generate`, and `npm.cmd run build` in `backend/`. Dependencies installed, Prisma Client generated, and TypeScript built successfully.
- Ran `docker compose up -d --wait` after starting Docker Desktop. Ran `npm.cmd run db:deploy` against `campus_booking` and `campus_booking_test`, then seeded the development database with `npm.cmd run db:seed`. A SQL count check verified 3 users, 3 rooms, and 4 bookings.
- The first HTTP run counted demo history in an assertion about new bookings. Scoped the assertion to confirmed bookings and reran it. Final `npm.cmd test` with `TEST_DATABASE_URL` passed 13 tests and compiled the backend. Six tests used in-memory data and seven used the dedicated PostgreSQL test database.
- The supplied files contained the checklist reference to Appendix B and the endpoint list in SRS §10. A standalone Appendix B template was unavailable, so the contract follows SRS §10. JWT integration and authenticated frontend wiring remain later checkpoint work.

## Check 4 database and frontend integration

- Used the campus-booking skill and read the SRS, master plan, milestone sheet and existing Check 3 evidence. The user confirmed that Check 4 is integration first and that authentication starts after review.
- Wired the existing Vue screens to one API client, preserved the Stitch layout, and added a timetable feed that contains only busy intervals.
- The sandboxed `docker compose ps` could not reach Docker. Ran `docker compose -p campus-booking-check4 --env-file .env.check4-local up -d --wait` with isolated local settings. `npm.cmd run generate`, `npm.cmd run db:deploy` on both databases and `npm.cmd run db:seed` on development succeeded. The second migration renamed both key timestamps in place.
- `npm.cmd test` with the dedicated `TEST_DATABASE_URL` passed 17 HTTP tests, including CORS, private schedule details, database-enforced overlap protection and restart persistence.
- The first `npm.cmd run lint` picked up generated Prisma output under `backend/dist`. Excluded generated build directories and reran lint successfully. `node --test tests/booking-rules.test.mjs` passed 7 tests, and `npm.cmd run build` passed with the local `VITE_API_URL`.
- Started the compiled PostgreSQL API using `node --env-file=.env.check4-local dist/main.js` and Vite using `node node_modules/vite/bin/vite.js --strictPort`. Ran a temporary Chrome DevTools smoke script. Corrected two harness waits so they checked completed navigation before testing the redirect or reloading. The final run passed catalogue, booking, reload, administrator route and key-return checks, plus a blocked-request connectivity error and retry.

## Check 5 authentication

- Reviewed the campus-booking skill, SRS guard table and master plan. Implemented the authentication checkpoint and added an explain-back example to `MILESTONES.md`.
- `npm.cmd install --offline` could not find the bcrypt package in the sandbox cache. Installed bcrypt, jsonwebtoken and their TypeScript definitions with npm network access. `npm.cmd run generate` and the backend build passed.
- Ran `npm.cmd run db:deploy` on the isolated development and dedicated test databases, then seeded the development account hashes using temporary environment values. `npm.cmd test` passed all 21 API tests in memory and PostgreSQL.
- Fixed a lint error in the login redirect expression. Final `npm.cmd run lint`, `npm.cmd run build` and `node --test tests/booking-rules.test.mjs` passed. A headless Chrome smoke test verified registration, account navigation, wrong-password feedback, sign-out and the sign-in requirement after refresh.
- `npm.cmd audit --omit=dev --json` reported five high-severity entries in the Prisma dependency chain. No dependency upgrade was forced.

## Check 6 search and verification

- Reviewed SRS §§5.4, 7.6 and 12. Implemented URL-backed list filters and paging, added API pagination assertions, Vue component tests, and a GitHub Actions workflow.
- Ran `npm.cmd run test:e2e` with dedicated PostgreSQL on port 55436. All 23 HTTP tests passed. Ran migrations on both the test and scale databases.
- Ran `npm.cmd run db:seed`, `npm.cmd run db:seed:scale`, and `npm.cmd run check:transparency` against the isolated scale database. The seed counted the requested 1,000 rooms and 10,000 bookings. The final run recorded 193, 201, and 164 ms for the respective 50-row endpoints, one successful reservation in a two-process race, and a successful retry after interruption and recovery.
- Updated the initial test dependencies after npm reported high and critical findings. Vitest 4 passed five component tests after limiting its discovery to Vue test files. The full frontend dependency install reports six moderate audit entries. The backend production scan still reports the five high-severity Prisma-chain entries. The frontend production scan reported zero findings.
- Ran `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd run test:unit`, and `node --test tests/booking-rules.test.mjs` successfully. The Chrome harness initially could not bind API port 3306. On port 3376 it verified room pagination from a bookmarked URL, search resetting the page, personal status and page navigation, and the administrator status and overdue filters.

### Rooms catalogue follow-up

- Queried the local development database and called both endpoints with a local verification session. `GET /rooms` returned 200 with three active rooms. The schedule endpoint also returned 200. Reproduced the catalogue dependency on availability in a Vue test and made the schedule status independent of the room cards.
- The first `npm.cmd run test:unit` exposed a bare nested `<template>` compiled as an inert HTML element. Removed the wrapper so the catalogue and filters render.

## Check 7 final review

- The user chose US-05. Ran `npm.cmd run test:unit -- tests/edit-booking.test.ts` before adding the edit UI. It failed on the missing Edit booking action and was committed on its own as `d3b2fa0`.
- Added the owner edit dialog, exact availability feedback on room details, and booking counts by room and status. Aligned duplicate-registration, room-capacity and inactive-room messages with the SPEC.
- A Chrome smoke test used the isolated PostgreSQL demo database. After the first API port failed its readiness check, the run on port 3361 verified an overlap rejection, preserved form values, successful retry, and saved timestamps.
- Ran `pg_dump` and `pg_restore` against an isolated sample database. The first count query lost its identifier quotes at the Windows command boundary. Piping SQL to `psql` preserved the quotes and confirmed 10,008 bookings in both the source and restored database.
- Ran `git grep -l -I -E` for common token and private-key signatures over reachable commits and checked the environment-file history. No signatures matched, and only placeholder examples were tracked. The local database and admin credential files are ignored.
- Cloned `develop` into a temporary directory with `git clone --no-local` and verified implementation commit `48db426`. Ran `npm.cmd ci --prefer-offline --no-audit` at the root and in `backend/`. Frontend lint, build, 9 Vitest tests, and 7 booking-rule tests passed. Prisma generation and migration verification passed, and `npm.cmd run test:e2e` passed all 23 API tests on memory and the dedicated PostgreSQL database. No tests were skipped.
