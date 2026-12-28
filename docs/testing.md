# Testing checklist

Use this checklist after installing dependencies and starting EventEase locally.

## Health and event discovery
- Open `/api/health` and confirm the JSON status is `ok`.
- Load the home page and confirm seeded events appear.
- Search by title, category, and venue; clear the search and confirm all events return.

## Account flows
- Register with valid details and confirm the account is created.
- Try a malformed email, short password, and duplicate email; confirm clear client errors.
- Sign out and sign back in.
- Call `/api/auth/me` with a valid token and without a token.

## Registration flows
- Register for an available event and confirm it appears under My registrations.
- Attempt to register for the same event again and confirm a conflict response.
- Try a non-existent event ID and confirm a not-found response.
- Verify event capacity handling with a disposable test database.

## Admin access
- Confirm a regular user receives `403` from `/api/admin/summary`.
- Promote a local test account to admin using the README instructions, sign in again, and confirm access.

Never run destructive tests against a database containing data you need to keep.
