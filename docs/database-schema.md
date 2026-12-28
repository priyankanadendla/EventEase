# SQLite data model

The application initializes its schema in `src/database.js`.

## `users`
- `id`: integer primary key.
- `name`: required display name.
- `email`: required unique email address.
- `password`: bcrypt password hash; plaintext passwords must never be stored.
- `role`: `user` by default; `admin` for administrative accounts.
- `created_at`: database-generated creation timestamp.

## `events`
- `id`: integer primary key.
- `title`, `category`, `description`, `venue`, and `event_date`: required event details.
- `capacity`: maximum attendee count.
- `price`: numeric ticket price, defaulting to zero.
- `created_at`: database-generated creation timestamp.

## `registrations`
- `id`: integer primary key.
- `user_id`: required foreign key to `users.id`.
- `event_id`: required foreign key to `events.id`.
- `created_at`: database-generated registration timestamp.
- A unique constraint on `(user_id, event_id)` prevents duplicate registrations.

## Indexes and integrity
Foreign-key enforcement is enabled on the SQLite connection. Indexes support event registration counts, per-user registration lookups, and event-date ordering. Update this document alongside schema migrations or constraint changes.
