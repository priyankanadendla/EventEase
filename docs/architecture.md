# EventEase architecture

EventEase is a small three-layer web application.

## Browser layer
`public/index.html`, `public/style.css`, and `public/app.js` provide event discovery and account interfaces. The browser calls same-origin JSON endpoints under `/api` and stores the current JWT and user summary in local storage.

## HTTP layer
`server.js` configures Express, JSON parsing, static asset hosting, the health endpoint, route mounting, and centralized API error handling.

## Route and authorization layer
`src/routes/auth.js` handles account registration, login, and the current-user endpoint. `src/routes/app.js` handles event discovery, registrations, and admin summary. `src/middleware.js` verifies bearer tokens and enforces the admin role.

## Persistence layer
`src/database.js` initializes SQLite tables and indexes and seeds sample events when the events table is empty. `better-sqlite3` provides synchronous prepared statements.

## Request flow
1. The browser sends a request to the Express API.
2. Route middleware validates authentication and authorization where required.
3. Route handlers use prepared SQL statements through the shared database connection.
4. Express returns JSON for API responses and serves static frontend assets separately.

Keep database access in route/service modules rather than browser code.
