# API contract · Check 5

This contract follows Campus Booking SRS v1.1 §10. Check 4 uses PostgreSQL through Prisma by default. The memory store remains available for the API test suite.

## Request conventions

- The base URL comes from `VITE_API_URL` in Vue and from the environment-configured host and port in NestJS. JSON requests use `Content-Type: application/json`.
- Send `Authorization: Bearer <accessToken>` for protected routes. Missing or invalid tokens return 401, a role mismatch returns 403, and a booking owned by someone else returns 404 where ownership is required.
- Send ISO 8601 booking times with an explicit offset or `Z`. API responses serialize times in UTC. For example, `09:00+07:00` is `02:00Z`. The admin date filter uses the campus calendar in UTC+07:00.
- List endpoints return `{ "data": [], "total": 0, "page": 1, "limit": 10 }`. `page` starts at 1 and `limit` is between 1 and 50.

## Authentication

`POST /auth/register` accepts `name`, `email`, and `password` (201). Registration creates a campus user. `POST /auth/login` accepts `email` and `password` (200). Both return `{ accessToken, expiresIn, user }`. The token expires after 30 minutes. User responses omit password hashes.

## Rooms

| Method and path | Role and input | Success |
| --- | --- | --- |
| `GET /rooms` | Any active user. Optional `search`, `minCapacity`, `location`, `facility`, `page`, `limit`, and a paired `startTime` and `endTime` to filter by availability | 200 active room list, sorted by name |
| `GET /rooms/:id` | Any active user. Inactive room details are admin-only | 200 Room |
| `GET /rooms/:id/availability` | Any active user. Required `startTime` and `endTime` query parameters | 200 `{ "available": true }` or false |
| `GET /rooms/schedule` | Any active user. Required `startTime` and `endTime`, up to 24 hours apart | 200 Array of busy intervals with `roomId`, `startTime`, and `endTime` |
| `POST /rooms` | Admin. Create Room body | 201 Room |
| `PATCH /rooms/:id` | Admin. Any subset of create fields plus `isActive` | 200 Room |
| `DELETE /rooms/:id` | Admin. Deactivates the room and preserves bookings | 204, empty body |

Create Room requires a nonblank `name` and `location`, a positive integer `capacity`, and a `facilities` array of strings.

```json
{ "name": "Study Room", "location": "Building A", "capacity": 8, "facilities": ["Whiteboard"] }
```

The Room response adds `id`, `isActive`, `createdAt`, and `updatedAt`.

## Bookings

| Method and path | Role and input | Success |
| --- | --- | --- |
| `POST /bookings` | Any active user. Create Booking body | 201 confirmed Booking |
| `GET /bookings/me` | Own bookings. Optional `status`, `period` (`upcoming` or `past` active bookings), `page`, `limit` | 200 Booking list, newest start time first |
| `GET /bookings/:id` | Owner or admin | 200 Booking |
| `PATCH /bookings/:id` | Owner of an upcoming confirmed booking. Optional `title`, `startTime`, `endTime` | 200 Booking |
| `PATCH /bookings/:id/cancel` | Upcoming confirmed booking owner, or admin of any confirmed booking | 200 cancelled Booking |
| `DELETE /bookings/:id` | Same access and validation as cancel. Preserves the record | 204, empty body |
| `PATCH /bookings/:id/issue-key` | Admin. Confirmed booking, from 15 minutes before start through end | 200 Booking with `KEY_ISSUED` |
| `PATCH /bookings/:id/return-key` | Admin. Issued key | 200 Booking with `COMPLETED` |
| `GET /admin/bookings` | Admin. Optional `roomId`, `date` (YYYY-MM-DD), `status`, `overdue` (true or false), `page`, `limit` | 200 Booking list, newest start time first |

Create Booking requires `roomId`, a nonblank `title`, and `startTime` and `endTime`. Start must be in the future, end must follow start, and duration must be at most 120 minutes. Adjacent reservations are allowed. Key return releases the rest of the slot immediately. A user with an overdue key cannot create another booking until the key is returned. Editing follows the checks specifically listed in BR-11, which reference BR-02 through BR-05.

```json
{
  "roomId": "r1",
  "title": "Project meeting",
  "startTime": "2032-05-05T10:00:00+07:00",
  "endTime": "2032-05-05T11:00:00+07:00"
}
```

The Booking response adds `id`, `userId`, `status`, `keyIssuedAt`, `returnedAt`, `overdue`, `createdAt`, and `updatedAt`. Possible statuses are `CONFIRMED`, `KEY_ISSUED`, `COMPLETED`, and `CANCELLED`. `overdue` is calculated at request time. Key timestamps are null until the corresponding action happens.

## Users

M2 adds administrator-only user CRUD for demo profiles. Profile creation always sets the role to `USER`. Account registration, credentials, and JWT login will use the future auth routes.

| Method and path | Body | Success |
| --- | --- | --- |
| `GET /users` | Optional `page`, `limit` query | 200 User list |
| `GET /users/:id` | None | 200 User |
| `POST /users` | Nonblank `name`, valid `email` | 201 User |
| `PATCH /users/:id` | Optional `name`, `email` | 200 User |
| `DELETE /users/:id` | None. Deactivates a campus user and preserves history | 204, empty body |

The User response contains `id`, `name`, normalized `email`, `role`, `isActive`, and `createdAt`.

## Errors

| Status | Meaning |
| --- | --- |
| 400 | Invalid input or a disallowed state transition. Unknown DTO properties are rejected. |
| 401 | Missing, unknown or deactivated demo identity |
| 403 | Active identity lacks the required role |
| 404 | Missing resource or booking inaccessible to the caller |
| 409 | Overlap, overdue key or an email already in use |

All errors contain a numeric `statusCode`, a string `message`, and a `fieldErrors` list. The list is empty when the problem does not apply to a specific field.

```json
{
  "statusCode": 400,
  "message": "End time must be after start time",
  "fieldErrors": [{ "field": "endTime", "message": "End time must be after start time" }]
}
```

`GET /admin/stats` returns administrator-only totals, counts by room and status, and the overdue key count. The key rules apply to the reservation's scheduled window. Extended physical access restrictions for an overdue key remain a policy question.
