# Meeting room booking ERD

```mermaid
erDiagram
  USER ||--o{ BOOKING : makes
  ROOM ||--o{ BOOKING : hosts

  USER {
    string id PK
    string name
    string email UK
    role role
    boolean isActive
    timestamptz createdAt
  }

  ROOM {
    string id PK
    string name
    string location
    int capacity
    string_array facilities
    boolean isActive
    timestamptz createdAt
    timestamptz updatedAt
  }

  BOOKING {
    string id PK
    string userId FK
    string roomId FK
    string title
    timestamptz startTime
    timestamptz endTime
    status status
    timestamptz key_issued_at
    timestamptz returned_at
    timestamptz createdAt
    timestamptz updatedAt
  }
```

A room can have zero or many bookings over time. A booking reserves exactly one room, so its `roomId` foreign key is required. For example, the same room can host a 10:00 booking and an 11:00 booking. Each reservation records its own time, owner and key status. A many-to-many relation would allow one reservation to claim several rooms, which this workflow has no need to represent.

Users have the same one-to-many relation to bookings. Deactivating users or rooms preserves booking history. PostgreSQL enforces both foreign keys and rejects overlapping active bookings for the same room.
