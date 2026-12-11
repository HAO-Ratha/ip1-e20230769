# Meeting Room Booking (Vue 3 + TypeScript + Pinia)

```bash
npm ci
npm run dev        # http://localhost:5173
npm run lint       # ESLint for Vue, TypeScript, and tests
npm run build      # type-check + production build
node --test tests/booking-rules.test.mjs  # Node 22.18+
```

## Check 1 demo

After starting Vite, open `/login` and sign in as the suggested campus user, Pisey. Use **Rooms**, **Book a Room**, and **My Bookings** in the navigation to open the other three checkpoint screens. The demo uses local sample data and needs only Node.js and npm.

See the [MVP specification](docs/SPEC.md) and [Check 1 wireframes](docs/wireframes/README.md).

## Check 2 prototype

Open **Rooms** and select a room name to see its details. The booking form accepts a date, start and end times, and minimum capacity. Confirm a booking and select **View my bookings** to see it immediately. In the administrator demo, **Bookings & Keys** lets you issue keys within the handover window and return issued keys. See the [frontend review](docs/REVIEW.md).

## Structure
```
src/
  types/            Room, Booking, User, SearchCriteria
  utils/time.ts     time math + option lists (08:00–18:00 working day)
  services/        local JSON mock API and booking rules
  stores/
    auth.ts         step 01 Sign in (demo, localStorage)
    rooms.ts        rooms list + schedule filter
    bookings.ts     bookings, availability, cancellation and key actions
    bookingFlow.ts  steps 02–06: search → check times → title → confirm → view
  router/           route guard redirects to /login
  components/       AppHeader, AppSidebar, StatCards, RoomSchedule (timeline),
                    BookPanel, UpcomingBookings, BookingStepper, DayBar, DateNavigator
  views/            Dashboard, BookRoom, Rooms, RoomDetail, MyBookings, AdminBookings, Reports, Login, NotFound
public/mock/       room and booking fixtures
```

## Behaviour worth knowing
- Valid bookings are confirmed immediately. Confirmed and key-issued bookings hold their scheduled slots. Returning a key completes the booking and releases the remaining time.
- Select the Administrator demo role to open **Bookings & Keys**. The seeded overdue key belongs to Sokha. Use the Campus user role with the name Sokha to try the overdue booking restriction.
- Mock bookings live in the current tab and reset on reload. Time entry uses the browser timezone.
- Week/Month schedule views, i18n (EN button), and help are placeholders.
