# Nexora Organization Management System

A React/Vite organization dashboard backed by an Express API and a local SQLite database. The API initializes `server/data/organization.sqlite` and seeds a demo organization the first time it starts.

## Run locally

From the `client` directory:

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set a private `JWT_SECRET` for any shared or deployed environment.
3. Run both services with `npm run dev:all`.
4. Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

Alternatively, run `npm run server` and `npm run dev` in separate terminals. Vite proxies `/api` requests to `http://localhost:3001`.

## Demo access

- Email: `admin@nexora.local`
- Password: `Nexora123!`

This demo account is seeded only when the database has no users. Change/remove it before deploying. New accounts can also be created from the signup page.

## Persistence and API

SQLite data is stored locally in `server/data/organization.sqlite` (ignored by Git). Back it up before deleting/resetting the database. Delete that file and restart the API to recreate the demo data.

The API supports authenticated CRUD for employees, departments, teams, attendance, leave requests, announcements, and holidays, as well as profile, organization settings, dashboard metrics, and user administration. Passwords are hashed with bcrypt; API sessions use bearer tokens.

For production, configure a strong random `JWT_SECRET`, HTTPS, a restricted `CLIENT_ORIGIN`, and a managed database/backup strategy. SQLite is intended for local development and modest single-instance use.
