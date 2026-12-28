# Contributing to EventEase

Thanks for helping improve EventEase.

## Before making changes
- Use Node.js 22 and install dependencies with `npm ci`.
- Create a focused branch from the latest `main`.
- Keep changes small and avoid committing `.env`, database files, or `node_modules`.

## Development
- Start the application with `npm start`.
- Open `http://localhost:4200`.
- Check the API health endpoint at `/api/health`.
- Run `node --check` on changed JavaScript files.

## Pull requests
- Explain the user-visible problem and the approach taken.
- Include manual or automated validation steps and their results.
- Keep unrelated formatting or refactoring out of feature changes.
- Never include real credentials, personal data, or production database files.

## Reporting problems
Use the repository issue templates and include reproducible steps without secrets.
