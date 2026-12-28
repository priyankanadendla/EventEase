# Security policy

## Supported version
Security fixes are intended for the latest version on the `main` branch.

## Reporting a vulnerability
Do not publish exploitable details, credentials, personal information, or proof-of-concept payloads in a public issue. Contact the repository owner privately through GitHub's available private vulnerability reporting or security contact options.

Include the affected component, impact, reproduction steps in a local test environment, and any suggested mitigation. Redact tokens, passwords, email addresses, and database contents.

## Secret handling
- Never commit `.env`, JWT secrets, passwords, or production database files.
- Rotate any credential that may have been exposed.
- Use a strong `JWT_SECRET` in production.
- Avoid logging authorization headers or password values.

## Scope
This policy covers the EventEase repository and its maintained application code. Do not test systems or data you do not own or have permission to assess.
