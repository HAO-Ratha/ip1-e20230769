# Milestones

## M0 · Proposal

### Which story did you cut from the MVP, and why?

The early prototype included a story for administrators to approve every booking manually. That story was removed because Campus Booking confirms valid requests automatically when the room is available, the booking passes validation, and the caller is eligible to book. This lets students and staff reserve a room immediately while administrators can still manage reservations and issue or receive keys.

See the [M0 proposal](docs/PROPOSAL.md).

## M1 frontend prototype

### What state lives in the store and what stays inside a component? Why?

Pinia holds the demo session, room catalogue, and booking records because several pages need the same data. After the mock API confirms a booking, the booking store updates its list, so My Bookings and the room schedule see the change immediately. The booking draft lives in Pinia too because the dashboard search and booking page share it.

An individual component holds state such as the header menu, the administrator page's overdue filter, and feedback from one cancellation attempt. That state belongs to the screen that uses it and can reset when the screen closes.

## M2 backend API

### Why did you choose a one-to-many relation?

A room can host many bookings over time, and a single booking reserves one room. The booking stores the room ID as a required foreign key, along with the owner, time period and key lifecycle. This keeps reservations for a room easy to query and gives PostgreSQL a room key for checking overlaps. For example, one room can have a 10:00 booking followed by an 11:00 booking, each with its own organizer and status. A user can similarly own many bookings, with a required user ID on every booking.

See the [ERD](docs/ERD.md) and [API contract](docs/API.md).

## Check 4 integration practice

1. **0:00–0:35** Open Rooms as Pisey. Show that the room list and busy time ranges load from the backend.
2. **0:35–1:25** Choose a room, select a free time, confirm the booking and open My Bookings. Refresh to show that the record is still there.
3. **1:25–2:20** Switch to the Administrator profile and open Bookings & Keys. Return a seeded outstanding key and show the resulting Completed status. If demonstrating issue as well, prepare a confirmed booking within its 15-minute handover window.
4. **2:20–3:00** Restart the backend, reload My Bookings and show the persisted record. Point to `VITE_API_URL` and the centralized client.

The Check 4 demo used a local profile selector. The live practice presentation is pending.

## Check 5 authentication

### Where is the token stored?

The access token lives in browser memory for the current page. The API client sends it in the Authorization header. Signing out, expiring the session, or reloading the page clears that browser session. A script injected into the page could still make requests during an active session. A copied token can be replayed until its 30-minute expiry.

### What bug would one test catch?

The key-action access test checks both issue and return. An unauthenticated caller gets 401, and a signed-in campus user gets 403 even when using the same endpoint as an administrator. This catches a regression where a key action accidentally becomes available to someone outside the admin role.

## Check 7 test-first story

US-05 covers editing an upcoming booking. Commit `d3b2fa0` adds a Vue test that fails when the owner has no Edit booking action. Commit `48db426` adds the edit form and the shared API client call. The test checks that saving sends a PATCH request and refreshes the visible booking. The HTTP suite checks that another user and an administrator who does not own the booking receive 404, and that a conflicting edit returns 409.
