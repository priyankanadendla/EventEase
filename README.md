# EventEase

Event planning, registration and attendee management system.

## Stack
- Frontend: HTML, CSS, vanilla JavaScript
- Backend: Node.js, Express REST API
- Database: SQLite using better-sqlite3
- Authentication: bcrypt password hashing and JWT

## Run
1. Install Node.js 18 or newer.
2. Extract this ZIP and open this folder in VS Code.
3. Open terminal in this folder and run:
   ```bash
   npm install
   npm start
   ```
4. Open http://localhost:4200

The SQLite database is created automatically on first start.

## Test
- Register a normal user from the UI.
- Sign in and test the main workflow.
- Check API health at `/api/health`.
- Authenticated endpoints require `Authorization: Bearer <token>`.

## Admin access for local testing
Register an account first. Open the generated SQLite database using a SQLite browser and run:
```sql
UPDATE users SET role='admin' WHERE email='your-email@example.com';
```
Sign out and sign in again so the new role is included in the JWT.

## Notes
This is a local development project. Configure a strong JWT_SECRET in your environment before deployment, add rate limiting and HTTPS, and review authorization and input validation for production.


## Organizer operations workspace

Administrators can open the organizer console at /admin.html after signing in with an account whose role is admin. The console provides event-level registration and attendance metrics, attendee search and check-in, waitlist promotion, in-app announcements, session scheduling, attendee feedback, and an event activity trail.

### Organizer API

All endpoints below require a bearer token. Endpoints marked Admin additionally require the admin role.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | /api/operations/events/summary | Admin | Paginated event performance summary |
| GET | /api/operations/analytics | Admin | Portfolio totals, category breakdown, daily trend and top events |
| GET | /api/operations/events/:id/metrics | Admin | Detailed event metrics |
| GET | /api/operations/events/:id/dashboard | Admin | Registration, attendance and feedback snapshot |
| GET | /api/operations/events/:id/attendees | Admin | Searchable attendee list and check-in filter |
| POST / DELETE | /api/operations/registrations/:id/check-in | Admin | Record or reverse an attendee check-in |
| GET | /api/operations/events/:id/attendees.csv | Admin | Export all attendee pages as spreadsheet-safe CSV |
| GET | /api/operations/events/:id/waitlist | Admin | Inspect the FIFO waitlist |
| POST | /api/operations/events/:id/waitlist/promote | Admin | Promote the next attendee when capacity permits |
| POST | /api/operations/events/:id/announcements | Admin | Publish an attendee, waitlist or shared announcement |
| GET | /api/operations/events/:id/feedback | Admin | Review feedback and rating aggregates |
| GET | /api/operations/events/:id/audit | Admin | Inspect the event audit trail |
| GET / POST | /api/operations/events/:id/sessions | Signed in / Admin | View sessions or create an event session |
| POST / DELETE | /api/operations/sessions/:id/book | Signed in | Book or cancel a session reservation |
| DELETE | /api/operations/sessions/:id | Admin | Delete an unbooked session |
| POST / DELETE | /api/operations/events/:id/waitlist | Signed in | Join or leave an event waitlist |
| GET | /api/operations/events/:id/announcements | Signed in | Read announcements visible to the attendee |
| POST | /api/operations/events/:id/feedback | Signed in | Submit or update post-event feedback |
| DELETE | /api/operations/events/:id/registration | Signed in | Cancel a registration and trigger FIFO promotion |

### Data and consistency

- Waitlist promotion and session booking use SQLite transactions to keep capacity checks and writes atomic.
- A user must be registered for an event before booking one of its sessions.
- A user cannot reserve overlapping sessions for the same event.
- Feedback is limited to registered attendees after the event date.
- Check-ins are idempotent; repeated scans do not create duplicate records.
- CSV values are quoted and formula-like values are prefixed to reduce spreadsheet formula injection risk.
- The organizer activity log records check-ins, cancellations, waitlist actions, announcements and feedback changes.

### Tests

Run the complete test suite with npm test. The new tests cover event operations, FIFO promotion, check-in idempotency, announcement audience visibility, feedback rules, session capacity and schedule conflicts, analytics aggregation, and CSV safety.
