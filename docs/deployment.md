# Deployment notes

EventEase serves its API and static frontend from one Node.js application.

## Runtime
- Use Node.js 22.
- Install locked dependencies with `npm ci`.
- Start with `npm start`.
- Set `PORT` when provided by the host; the default is `4200`.

## Production configuration
Set `NODE_ENV=production` and provide a long, random `JWT_SECRET` through the hosting provider's secret manager. Never commit `.env` or paste secrets into issue reports. The app intentionally fails to start in production when `JWT_SECRET` is missing.

## Persistent storage
SQLite writes to `eventease.db` relative to the process working directory. Use persistent writable storage and back up the database before upgrades. Do not use an ephemeral filesystem for data that must survive restarts.

## Operational checklist
- Terminate HTTPS at a trusted platform or reverse proxy.
- Restrict CORS to known origins before exposing the API cross-origin.
- Test database backup and restore procedures.
- Monitor logs without logging passwords or bearer tokens.
- Review dependency updates and CI results before release.
