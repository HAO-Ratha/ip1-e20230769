# Campus Booking proposal

## Problem

Students and staff need a reliable way to find an available campus meeting room and reserve it for a specific time. Without a shared view of reservations, overlapping bookings and unclear key handovers can leave people unable to use the room they planned to book.

## Target users and roles

| Role | Who uses it | What they do |
| --- | --- | --- |
| Registered campus user | Students and staff who need a meeting room | Find rooms, check availability, reserve a room, and manage their own bookings. |
| Administrator | Campus staff responsible for rooms and keys | Manage rooms and bookings, issue and receive keys, and follow up on overdue keys. |

## MVP scope

### Must-have

- Register, sign in, and sign out. Enforce roles and booking ownership.
- Browse active rooms and check availability for a selected date and time.
- Confirm valid reservations automatically, reject overlaps, and limit bookings to two hours.
- View personal bookings, edit eligible upcoming bookings, and cancel eligible reservations.
- Let administrators create, update, and deactivate rooms, manage bookings, and view basic booking statistics.
- Record key issue and return. Release the room as soon as the key is returned and block new bookings by users holding overdue keys.
- Provide search, filtering, and pagination on room and booking lists.

### Nice-to-have after the MVP

- Recurring reservations for meetings that repeat on a schedule.
- Email or messaging notifications for reservations and key reminders.

## User stories

| ID | Story |
| --- | --- |
| US-01 | As a campus user, I want to register and sign in so I can reserve rooms. |
| US-02 | As a campus user, I want to search active rooms and check availability so I can find a room that fits my meeting. |
| US-03 | As a campus user, I want to book an available room so I can hold a meeting. |
| US-04 | As a campus user, I want to see my bookings so I can review my plans. |
| US-05 | As a campus user, I want to edit my eligible upcoming booking so I can fix its title or time. |
| US-06 | As a campus user, I want to cancel my eligible upcoming booking so another user can reserve the slot. |
| US-07 | As an administrator, I want to manage rooms so the room list stays accurate. |
| US-08 | As an administrator, I want to manage all bookings and view basic statistics so I can resolve problems. |
| US-09 | As an administrator, I want to record key handover and return so the room becomes bookable when the key is returned. |
| US-10 | As an administrator, I want to see overdue keys so I can follow up with the people holding them. |

## Acceptance criteria for the three core stories

### US-01 · Register and sign in

- A valid name, unique email, and password of at least eight characters create a registered user account.
- A duplicate email is rejected. A wrong password returns HTTP 401.
- Valid credentials return a JWT and open the room list.

### US-02 · Find an available room

- The list displays active rooms with capacity, location, and facilities. Users can search by room name or location and filter by minimum capacity.
- Availability uses the requested date and time. An overlapping confirmed or key-issued booking makes the room unavailable for that slot.
- An end time at or before the start time shows an inline validation message.

### US-03 · Book a room

- A valid request returns HTTP 201 and creates a confirmed booking immediately.
- A past or current start time, an invalid time range, a duration over two hours, or an inactive room is rejected.
- An overlap for the same room or an overdue key held by the caller returns HTTP 409. Adjacent slots are allowed.

See the [full acceptance criteria and access rules](SPEC.md).

## Entities and relationships

| Entity | Main attributes | Relationships |
| --- | --- | --- |
| User | `id`, name, email, password hash, role, creation time | One user can create many bookings. |
| Room | `id`, name, location, capacity, facilities, active flag | One room can receive many bookings over time. |
| Booking | `id`, `user_id`, `room_id`, title, start time, end time, status, key issue time, key return time | Each booking belongs to exactly one user and one room. |

### Entity relationship diagram

```mermaid
erDiagram
    USER ||..o{ BOOKING : creates
    ROOM ||..o{ BOOKING : receives

    USER {
        string id PK
        string name
        string email UK
        string password_hash
        string role
        datetime created_at
    }

    ROOM {
        string id PK
        string room_name
        string location
        int capacity
        string[] facilities
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    BOOKING {
        string id PK
        string user_id FK
        string room_id FK
        string title
        datetime start_time
        datetime end_time
        string status
        datetime key_issued_at "Optional until key issue"
        datetime returned_at "Optional until key return"
        datetime created_at
        datetime updated_at
    }
```

A user or room can have zero or more bookings. Each booking references exactly one user and one room through `user_id` and `room_id`.

## Chosen stretch feature

**Search, filtering, and pagination across room and booking lists.** Room lists support name or location search and a minimum capacity filter. Personal bookings can be filtered by status. Administrators can filter bookings by room, date, status, or overdue key. Lists are paginated, and the frontend stores filters and page numbers in the URL. This is the advanced feature defined in SRS v1.1 §5.4 and is part of the planned MVP delivery.
