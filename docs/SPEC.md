# Campus Meeting Room Booking specification

This document records the ten MVP stories and API access rules from Campus Meeting Room Booking System SRS v1.1 §§5–6. The current Vue screens use local fixtures and demo sign-in. The criteria below describe the full MVP.

## Check 1 wireframes

Each image shows the desktop and mobile versions side by side.

### Login · `/login`

![Desktop and mobile sign-in screens with a name field and demo role selector](../resource/Web-page/Login.png)

### Rooms · `/rooms`

![Desktop room grid and mobile room list with search, filters, and availability](../resource/Web-page/Room.png)

### Book a Room · `/book`

![Desktop and mobile booking screens with room selection and a booking summary](../resource/Web-page/Book%20a%20room.png)

### My Bookings · `/bookings`

![Desktop and mobile reservation lists with status tabs and booking actions](../resource/Web-page/My%20booking.png)

## Roles

| Role | Responsibilities |
| --- | --- |
| Registered user (`USER`) | Sign in, browse active rooms, check availability, create bookings, and view, edit, or cancel eligible bookings they own. |
| Administrator (`ADMIN`) | Use the shared booking features, manage rooms, view all bookings, cancel confirmed bookings, record key handover and return, and view overdue keys and booking statistics. Editing a booking still requires ownership. |

Public registration creates a `USER` account. The database seed creates the first administrator. The API checks authentication, roles, and ownership on protected operations. The frontend sends signed-out users to Login and blocks administrator pages for ordinary users (FR-16).

## User stories and acceptance criteria

### US-01 · Register and sign in

**Done.** Registration and login are covered by the HTTP suite, including duplicate email, wrong password and JWT issuance.

As a campus user, I want to register and sign in so I can book rooms. (FR-01, FR-02)

- A valid name, email, and password of at least eight characters create a `USER` account.
- An existing email is rejected with “Email is already registered”.
- A wrong password returns HTTP 401 with “Invalid email or password”.
- A successful login returns a JWT and opens the room list.

### US-02 · Browse rooms and check availability

**Done.** The catalogue supports search, capacity and paging. Room details check explicit slots and show when a room is unavailable.

As a campus user, I want to browse and search active rooms and check their availability for a date and time so I can find a free room. (FR-03, FR-04, FR-15)

- The room list shows active rooms with capacity, location, and facilities.
- I can search by name or location, filter by minimum capacity, and page through results.
- I can choose a date, start time, and end time. The availability check shows rooms with an overlapping `CONFIRMED` or `KEY_ISSUED` booking as unavailable.
- When the end time is at or before the start time, the interface shows “End time must be after start time”.

### US-03 · Book an available room

**Done.** The booking form and API enforce valid times and the two-hour maximum. PostgreSQL tests cover overlap, adjacent slots, deactivated rooms and overdue keys.

As a campus user, I want to book an available room so I can hold a meeting. (FR-05–FR-08, FR-12, FR-19)

- A valid request returns HTTP 201 and creates a `CONFIRMED` booking immediately.
- A booking over two hours shows “Booking cannot be longer than 2 hours”.
- A start time that is at or before the current time shows “Start time must be in the future”. The end time must be after the start time.
- An overlapping booking for the same room returns HTTP 409 with “Room is already booked for this time”. Adjacent slots are allowed.
- A deactivated room is rejected with “Room is not available for booking”.
- A user with an overdue key receives HTTP 409 with “Return the key of your previous booking first”.

### US-04 · View my bookings

**Done.** My Bookings shows the signed-in user's reservations with status filtering and paging. The API rejects another user's booking ID.

As a campus user, I want to see my upcoming and past bookings so I can review my plans. (FR-09, FR-15)

- My Bookings shows only my reservations, with status `CONFIRMED`, `KEY_ISSUED`, `COMPLETED`, or `CANCELLED`.
- I can filter by status and page through the results.
- An ordinary user requesting another user's booking by ID receives HTTP 404.

### US-05 · Edit an upcoming booking

**Done.** My Bookings exposes the edit action for an upcoming confirmed booking owned by the signed-in user. The test-first Vue test and HTTP suite cover saving, overlap and ownership.

As a campus user, I want to edit my own upcoming booking so I can fix its title or time. (FR-14, BR-11)

- The owner can change the title, start time, or end time of an upcoming `CONFIRMED` booking.
- The booking is excluded from its own overlap check. Time, duration, room, and overlap checks use the corresponding US-03 messages.
- An edit to a booking that has started or has a status other than `CONFIRMED` returns HTTP 400.
- A request to edit another user's booking returns HTTP 404, including when the caller is an administrator.
- SRS §5.2 applies the same rules as US-03, while BR-11 names BR-02 through BR-05. Whether to block an edit when the owner holds an overdue key is open for review.

### US-06 · Cancel an upcoming booking

**Done.** The Vue action is available for eligible bookings. HTTP tests cover retaining cancellation history, freeing the slot and returning 404 for another user's booking.

As a campus user, I want to cancel my upcoming booking so another user can book the slot. (FR-09, BR-07, BR-08)

- Cancelling my upcoming `CONFIRMED` booking marks it `CANCELLED`, preserves it in history, and frees the slot.
- A booking with a status other than `CONFIRMED` cannot be cancelled. An attempt after key handover returns HTTP 400, and the key must be returned to complete the booking.
- An ordinary user attempting to cancel another user's booking receives HTTP 404.

### US-07 · Manage rooms

**Not done.** The API and role tests cover room creation, updates and deactivation. The administrator has no room-management screen.

As an administrator, I want to create, update, and deactivate rooms so the room list stays accurate. (FR-10, BR-10)

- An administrator can create, update, and deactivate a room.
- Capacity at or below zero shows “Capacity must be greater than 0”.
- Deactivation prevents new bookings and preserves existing booking records.
- Ordinary users receive HTTP 403 on admin room changes.

### US-08 · Manage all bookings

**Done.** Bookings & Keys supports filtering, paging and confirmed-booking cancellation. Reports shows counts by room and status.

As an administrator, I want to see and manage all bookings so I can resolve booking problems. (FR-11, FR-13, FR-15)

- Administrators can page through all bookings and filter by room, date, status, or overdue key.
- Administrators can cancel any `CONFIRMED` booking.
- Statistics show booking counts per room and per status.
- Ordinary users receive HTTP 403 on the admin list and statistics endpoints.

### US-09 · Record key handover and return

**Done.** Bookings & Keys exposes issue and return actions. Fixed-clock tests cover the handover window, timestamps, permissions and early release.

As an administrator, I want to record key handover and return so the room becomes bookable as soon as the key is returned. (FR-17, FR-18, BR-12, BR-13)

- Administrators can issue the key for a `CONFIRMED` booking from 15 minutes before its start through its scheduled end, inclusive. The status becomes `KEY_ISSUED` and the issue time is saved. A request outside that window returns HTTP 400.
- Returning an issued key changes the booking to `COMPLETED` and saves the return time.
- The completed booking immediately stops blocking the room. Another user can reserve the remainder of the slot if no other booking blocks it.
- Ordinary users receive HTTP 403 on both key actions.

### US-10 · Track overdue keys

**Done.** The admin list shows and filters overdue keys. HTTP tests verify that returning the key removes the holder's booking restriction.

As an administrator, I want to see overdue keys so I can follow up with the people holding them. (FR-19, BR-14)

- A `KEY_ISSUED` booking whose end time has passed displays `OVERDUE` in the admin list. The stored booking status stays `KEY_ISSUED` until return.
- Administrators can filter the list with `overdue=true`.
- A user holding an overdue key cannot create new bookings. Attempts return HTTP 409 with “Return the key of your previous booking first”.
- The user can book again once they have returned all overdue keys.

## API guard table

This is the access contract in SRS §5.3. `401` means authentication is required, and `403` means the caller's role is insufficient. An owner-only request returns `404` for an unknown ID or for a booking owned by someone else. Booking time and status rules still apply after authorization.

| Endpoint | No token | `USER` | `ADMIN` |
| --- | --- | --- | --- |
| `POST /auth/register`, `POST /auth/login` | Allowed | Allowed | Allowed |
| `GET /rooms`, `GET /rooms/:id` | 401 | Allowed | Allowed |
| `GET /rooms/:id/availability` | 401 | Allowed | Allowed |
| `POST /rooms`, `PATCH /rooms/:id` | 401 | 403 | Allowed |
| `POST /bookings` | 401 | Allowed | Allowed |
| `GET /bookings/me` | 401 | Own bookings | Own bookings |
| `GET /bookings/:id` | 401 | Owner only, otherwise 404 | Allowed |
| `PATCH /bookings/:id` | 401 | Owner only, otherwise 404 | Owner only, otherwise 404 |
| `PATCH /bookings/:id/cancel` | 401 | Owner only, otherwise 404 | Allowed |
| `PATCH /bookings/:id/issue-key`, `PATCH /bookings/:id/return-key` | 401 | 403 | Allowed |
| `GET /admin/bookings`, `GET /admin/stats` | 401 | 403 | Allowed |

## List behavior

| List | Filters | Default order |
| --- | --- | --- |
| Rooms | `search` by name or location, `minCapacity` | Room name A–Z |
| My bookings | `status` | Start time, newest first |
| All bookings | `roomId`, `date`, `status`, `overdue` | Start time, newest first |

Each list accepts `page` and `limit` and returns `{ data, total, page, limit }`. Defaults are page 1 and limit 10, with a maximum limit of 50. A page below 1, a limit above 50, or an unknown status returns HTTP 400. A page past the last one has an empty `data` list and the correct `total`. The frontend keeps filters and the current page in the URL and provides Previous and Next controls.

## Open SRS decisions

- SRS §4.2 expects administrators to view all rooms, while §10 describes `GET /rooms` as an active-room list. The administrator listing contract needs review before implementation.
- BR-05 checks overlap within scheduled intervals and BR-14 blocks new bookings by the overdue key holder. The policy for room access after an overdue booking's scheduled end and for early handover alongside a neighboring booking needs review.
