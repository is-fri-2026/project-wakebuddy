# Data Model

Entities: **User**, **Alarm**, **Mission**, **WakeEvent**, **BuddyLink**. Requirements met: 5 entities; one 1:N (User → Alarm), one M:N (Alarm ↔ Mission through `alarm_missions`), and one M:N between users (BuddyLink).

```mermaid
erDiagram
    USER ||--o{ ALARM : owns
    ALARM ||--o{ WAKE_EVENT : produces
    ALARM }o--o{ MISSION : "uses (alarm_missions)"
    USER ||--o{ BUDDY_LINK : "requests (requester_id)"
    USER ||--o{ BUDDY_LINK : "receives (buddy_id)"

    USER {
        uuid id PK
        string email UK "unique, not null"
        string password_hash "not null"
        string display_name
        enum role "member | admin"
        string push_token "nullable"
        timestamp created_at
    }

    ALARM {
        uuid id PK
        uuid user_id FK "-> USER.id, not null"
        string alarm_time "HH:MM, not null"
        smallint weekdays_mask "bitmask 1-127"
        boolean enabled
        int escalation_minutes "default 10"
        timestamp created_at
        timestamp updated_at
    }

    MISSION {
        uuid id PK
        string type "math | qr | squat | pushup"
        string title
        jsonb config
        boolean active
    }

    WAKE_EVENT {
        uuid id PK
        uuid alarm_id FK "-> ALARM.id, not null"
        uuid user_id FK "-> USER.id, not null (denormalised for queries)"
        timestamp rang_at
        timestamp dismissed_at "nullable"
        boolean mission_completed
        boolean escalated
        string notification_status "nullable: sent | failed"
        timestamp synced_at "nullable, when the app reported the outcome"
    }

    BUDDY_LINK {
        uuid id PK
        uuid requester_id FK "-> USER.id"
        uuid buddy_id FK "-> USER.id"
        enum status "pending | accepted"
        timestamp created_at
    }
```

## Entities

| Entity | Description | Important rules / constraints |
|--------|-------------|-------------------------------|
| User | A registered person, either a member or an admin | `email` is unique. `role` is `member` or `admin`. Deleting a user removes their alarms, wake events, and buddy links. |
| Alarm | A repeating wake-up time owned by one user | `alarm_time` is required. `weekdays_mask` is between 1 and 127. An alarm must have at least one mission to be enabled. |
| Mission | A task the user completes to dismiss an alarm | `type` is one of `math`, `qr`, `squat`, `pushup`. `squat` and `pushup` missions store their rep target in `config`. Disabled missions (`active = false`) cannot be attached to new alarms. |
| WakeEvent | One record each time an alarm rings | `mission_completed` and `escalated` cannot both be true. `synced_at` records when the phone reported the outcome. |
| BuddyLink | A buddy relationship between two users | Unique on (`requester_id`, `buddy_id`). A user cannot be their own buddy. Only `accepted` links receive escalations. |

## Rules enforced by the database

The API checks input first to give clear errors. These rules also hold if something gets past the API:

- **Alarms:** `weekdays_mask` is 1 to 127, `alarm_time` is a valid `HH:MM` time, and `escalation_minutes` is 1 to 120.
- **Buddy links:** a user can't be their own buddy, and each (`requester_id`, `buddy_id`) pair is unique. The API also blocks the same link in the other direction.
- **Wake events:** `mission_completed` and `escalated` can't both be true.
- **Missions:** a mission can't be deleted while an alarm uses it. Disable it instead.
- **Users:** each email is unique.

The API makes sure every alarm has at least one active mission when it is created, or when its missions are changed. The database doesn't enforce this rule.

## Business rules

- A user can only read or change their own alarms, wake events, and buddy links. Other records return 404.
- An alarm escalates only when its window closes with no dismissal reported. A dismissal reported after escalation is recorded, but the escalation is not undone.
- Buddy invites are `pending` until accepted. Only accepted buddies receive notifications.
- `alarm_time` is stored as a `HH:MM` string (24-hour) and the API exposes `weekdays` as ISO day numbers 1 to 7 (Monday = 1); the database keeps the bitmask. Schema changes are made only through versioned migrations. The database is seeded with the default missions and one admin account so a fresh environment works immediately.
- No sleep, health, or biometric data is stored.
