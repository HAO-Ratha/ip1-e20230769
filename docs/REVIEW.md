# Check 2 frontend review

The Vue prototype uses TypeScript strict mode, Vite, Vue Router, and Pinia. The service reads [local JSON fixtures](../public/mock/fixtures.json) and retains booking changes in memory during the browser session. See the [wireframes](SPEC.md#check-1-wireframes) and the [M1 explain-back](../MILESTONES.md#m1-frontend-prototype).

## Route and screen review

| Screen | Review |
| --- | --- |
| `App.vue` | Loads the room and booking stores for the demo session and gives signed-in routes the shared Stitch header and navigation. |
| `LoginView.vue` · `/login` | The demo name and role are local form state. A protected route preserves the requested destination through sign-in. |
| `DashboardView.vue` · `/` | Composes the quick booking form, calendar, stats, and personal reservations using the shared stores. |
| `RoomsView.vue` · `/rooms` | Displays the Stitch search controls, availability filters, and responsive room cards. Room titles link to details and the card action opens booking for that room. |
| `RoomDetailView.vue` · `/rooms/:id` | Looks up the room by the router parameter and shows its photo, capacity, location, and facilities. An unknown ID shows the room-not-found state. |
| `BookRoomView.vue` · `/book` | Shows the four Stitch steps and a selected-booking summary. `v-model` binds date, time, capacity, and title. Occupied start times are marked and the original SRS messages stay associated with their fields. |
| `MyBookingsView.vue` · `/bookings` | Displays status tabs and cards for the signed-in user. Bookings appear immediately after navigation and cancellation uses a confirmation dialog. A Past tab keeps ended bookings with unfinished key status visible. |
| `AdminBookingsView.vue` · `/admin/bookings` | Applies the mock handover window to **Issue key** and shows **Return key** on issued bookings. Returning a key completes the booking and frees its slot. The overdue filter stays local to this view. |
| `ReportsView.vue` · `/reports` | Derives the existing demo report from the room and booking stores. |
| `NotFoundView.vue` · catch-all | Displays a 404 screen with a link to Rooms. The room detail view also uses it for unknown room IDs. |

## Reusable components

| Component | Review |
| --- | --- |
| `AppHeader.vue` | Renders desktop top navigation and the fixed mobile bottom bar. The third link is My Bookings for campus users and Bookings & Keys for administrators. Administrators can reach Reports and their own bookings from the account menu. |
| `BookPanel.vue` | Shares the booking draft with `/book` so the dashboard's date, time, length, and capacity carry into the flow. |
| `BookingStepper.vue` | Displays the current step from the booking flow. |
| `DateNavigator.vue` | Emits date changes back to the parent and has a compact mode for the schedule. |
| `LoadFeedback.vue` | Announces loading and error states and offers a retry through a component event. |
| `RoomPhoto.vue` | Uses the stored room illustrations and a fallback initial. |
| `RoomSchedule.vue` | Shows the selected day and room filter from the stores, along with occupied time blocks. |
| `StatCards.vue` | Displays counts and availability derived from shared state. |
| `UpcomingBookings.vue` | Displays the user's upcoming mock bookings and delegates cancellation to the booking store. |

## SRS traceability

| Requirements | Prototype evidence |
| --- | --- |
| FR-03 and FR-04 | Room list, parameterized detail, and date/time availability with occupied results. |
| FR-05 through FR-09 and FR-12 | Checked booking times, immediate confirmation, reactive My Bookings, and mock cancellation. |
| FR-16 | Demo route guard and administrator navigation visibility. |
| FR-17 through FR-19 | Mock key handover, return, and overdue tracking. Full API and database acceptance belongs to later checkpoints. |

## Browser evidence

- At 360 px, Chrome verified the login redirect, room list loading, a simulated fixture request failure, successful retry, parameterized room details, and the page and room 404 states.
- At 360 px, Chrome verified the empty My Bookings state, all three exact time validation messages, and the unavailable room result. A confirmed booking appeared in My Bookings in the same document, and cancelling it updated the same row.
- At 1440 px, Chrome verified that issuing a key holds the room and returning it makes the same time slot available immediately. The browser clock was set to 09:00 campus-local time for a deterministic handover window.

### Stitch alignment evidence

- Chrome verified the four Stitch screens at 360 px, 768 px, and 1440 px. Checks covered navigation placement, room card columns, image loading, overflow, search, filters, room details, booking validation, confirmation without reload, and cancellation.
- The desktop dashboard search carried its date, time, and capacity into the room-first wizard. The mobile account menu exposed authorized administrator links, and both mock key actions worked.
- Booking editing from the mockup requires review of the US-05 and BR-11 treatment of overdue keys. The prototype reflects the existing cancellation and key behavior and keeps ended bookings visible.
