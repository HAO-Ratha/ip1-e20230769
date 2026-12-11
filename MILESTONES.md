# Milestones

## M0 · Proposal

### Which story did you cut from the MVP, and why?

The early prototype included a story for administrators to approve every booking manually. That story was removed because Campus Booking confirms valid requests automatically when the room is available, the booking passes validation, and the caller is eligible to book. This lets students and staff reserve a room immediately while administrators can still manage reservations and issue or receive keys.

See the [M0 proposal](docs/PROPOSAL.md).

## M1 frontend prototype

### What state lives in the store and what stays inside a component? Why?

Pinia holds the demo session, room catalogue, and booking records because several pages need the same data. After the mock API confirms a booking, the booking store updates its list, so My Bookings and the room schedule see the change immediately. The booking draft lives in Pinia too because the dashboard search and booking page share it.

An individual component holds state such as the header menu, the administrator page's overdue filter, and feedback from one cancellation attempt. That state belongs to the screen that uses it and can reset when the screen closes.
