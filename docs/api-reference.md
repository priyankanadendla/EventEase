# EventEase REST API

The server exposes JSON endpoints under `/api`. Authenticated requests use `Authorization: Bearer <token>`.

## Health
- `GET /api/health` — returns API status.

## Authentication
- `POST /api/auth/register` — create an account with `name`, `email`, and `password`.
- `POST /api/auth/login` — authenticate with `email` and `password`.
- `GET /api/auth/me` — return the current token identity (authentication required).

## Events and registrations
- `GET /api/events` — list events; optional `q` query searches title, category, and venue.
- `POST /api/events/:id/register` — register the authenticated user for an event.
- `GET /api/registrations/mine` — list the authenticated user's registrations.

## Administration
- `GET /api/admin/summary` — return event, registration, and user totals (admin role required).

## Common responses
- `400` invalid request data; `401` missing/invalid/expired token; `403` insufficient role.
- `404` resource or API route not found; `409` duplicate registration or capacity conflict.
- `500` unexpected server error.

Keep this reference synchronized with route implementations when endpoints change.
