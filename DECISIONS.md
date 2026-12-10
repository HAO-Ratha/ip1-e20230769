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
