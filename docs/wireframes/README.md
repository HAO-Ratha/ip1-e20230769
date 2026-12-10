# Check 1 wireframes

The four layouts below map to the current [Vue demo](../../README.md). Sign in, open Rooms or Book a Room from the navigation, and open My Bookings to see the current user's reservations. On small screens, the navigation sits below the header and cards and form fields stack vertically.

## Login · `/login`

```text
┌─────────────────────────────────────────┐
│          Meeting Room Booking           │
│                                         │
│  Your name                              │
│  [ Pisey                              ] │
│  Demo role                              │
│  [ Campus user                        ▾]│
│                                         │
│  [               Sign in              ] │
└─────────────────────────────────────────┘
```

The Check 1 screen uses a name and a demo role. US-01 defines the eventual email and password flow and registration criteria. See [LoginView.vue](../../src/views/LoginView.vue).

## Rooms · `/rooms`

```text
┌─────────────────────────────────────────────────────────────┐
│ Meeting Room Booking                       [ Search rooms ] │
├─────────────────────────────────────────────────────────────┤
│ Dashboard   Rooms   Book a Room   My Bookings               │
├─────────────────────────────────────────────────────────────┤
│ Rooms                                                       │
│ ┌────────────────────────┐  ┌────────────────────────┐      │
│ │   Room illustration    │  │   Room illustration    │      │
│ │   Room A101             │  │   Room A102           │      │
│ │   Floor 1 · 12 seats   │  │   Floor 1 · 8 seats    │      │
│ │   Projector            │  │   TV screen            │      │
│ │   Free now              │  │   In use              │      │
│ └────────────────────────┘  └────────────────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

Each card shows room capacity, location, facilities, and current availability. Time-slot availability is checked from Book a Room. See [RoomsView.vue](../../src/views/RoomsView.vue).

## Booking form · `/book`

```text
┌─────────────────────────────────────────────────────────────┐
│ Dashboard   Rooms   Book a Room   My Bookings               │
├─────────────────────────────────────────────────────────────┤
│ Book a Room                                                 │
│ Search → Check times → Enter title → Confirm → View         │
│                                                             │
│ Date         Start      Length       Seats needed           │
│ [ select ]   [ 10:00 ]  [ 1 hour ]   [ 8 ]                  │
│ [ Find available rooms ]                                    │
│                                                             │
│ Check times     Room A101 · Floor 1 · 12 seats [ Select ]   │
│ Enter title     [ Meeting title                           ] │
│ Confirm         Room A101 · 10:00–11:00 [ Confirm booking ] │
│ View            Booking confirmed      [ View my bookings ] │
└─────────────────────────────────────────────────────────────┘
```

The rows below the search form represent successive screens. Length determines the displayed end time. An error appears near the current step so the user can correct their input. See [BookRoomView.vue](../../src/views/BookRoomView.vue).

## My Bookings · `/bookings`

```text
┌─────────────────────────────────────────────────────────────┐
│ Dashboard   Rooms   Book a Room   My Bookings               │
├─────────────────────────────────────────────────────────────┤
│ My Bookings                                                 │
│ Title          Room       When          Status     Action   │
│ Team sync      Room A101  Today 14:00   Confirmed  [Cancel] │
│ Design review  Room B201  Yesterday     Completed           │
│                                                             │
│ Empty state    No bookings yet                [Book a room] │
└─────────────────────────────────────────────────────────────┘
```

The page shows each reservation's title, room, time, and status. Cancel appears on eligible bookings. The empty state replaces the list when the user has no reservations. On phones, each booking is shown as a stacked row. See [MyBookingsView.vue](../../src/views/MyBookingsView.vue).
