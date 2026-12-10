# Meeting Room Booking (Vue 3 + TypeScript + Pinia)

```bash
npm ci
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
node --test tests/booking-rules.test.mjs  # Node 22.18+
```

## Check 1 demo

After starting Vite, open `/login` and sign in as the suggested campus user, Pisey. Use **Rooms**, **Book a Room**, and **My Bookings** in the navigation to open the other three checkpoint screens. The demo uses local sample data and needs only Node.js and npm.

See the [MVP specification](docs/SPEC.md) and [Check 1 wireframes](docs/wireframes/README.md).

## Structure
```
src/
  types/            Room, Booking, User, SearchCriteria
  utils/time.ts     time math + option lists (08:00–18:00 working day)
  services/        in-memory API and booking rules
  stores/
    auth.ts         step 01 Sign in (demo, localStorage)
    rooms.ts        rooms list + schedule filter
    bookings.ts     bookings, availability, cancellation and key actions
    bookingFlow.ts  steps 02–06: search → check times → title → confirm → view
  router/           route guard redirects to /login
  components/       AppHeader, AppSidebar, StatCards, RoomSchedule (timeline),
                    BookPanel, UpcomingBookings, BookingStepper, DayBar, DateNavigator
  views/            Dashboard, BookRoom, Rooms, MyBookings, AdminBookings, Reports, Login
```

## Behaviour worth knowing
- Valid bookings are confirmed immediately. Confirmed and key-issued bookings hold their scheduled slots. Returning a key completes the booking and releases the remaining time.
- Select the Administrator demo role to open **Bookings & Keys**. The seeded overdue key belongs to Sokha. Use the Campus user role with the name Sokha to try the overdue booking restriction.
- Mock bookings live in the current tab and reset on reload. Time entry uses the browser timezone.
- Week/Month schedule views, i18n (EN button), and help are placeholders.
