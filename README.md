<p align="center">
  <img src="frontend/src/assets/sanad-logo.png" alt="Sanad logo" width="300">
</p>

# Sanad | سند

Sanad is an Arabic learning app that helps beginners understand and use AI. Learners can create an account, talk with an AI assistant, work through three short lessons, and track their progress.

## What is in the app

- An animated introduction and a guided path into the app.
- Email and password registration and login with an HTTP-only session cookie.
- An AI chatbot powered by the Google Gemini API.
- Three lessons covering AI basics, writing prompts, and AI safety.
- Saved lesson progress and a completion screen.
- An admin dashboard for authorized accounts.

The safety quiz can save completion for lesson 3. Evaluation and automatic completion for lessons 1 and 2 are still being integrated; the frontend shows an unavailable message when that endpoint is absent.

## Technology

| Area | Tools |
| --- | --- |
| Frontend | React, Vite, JavaScript, CSS, Three.js |
| Backend | Node.js, Express, REST API |
| Data and sessions | SQLite, `better-sqlite3`, `express-session` |
| Passwords | `bcryptjs` |
| AI | Google Gemini API, called from the backend |

Firebase deployment is planned but has not been configured in this repository.

## Run locally

Use Node.js **22.12 or newer** and npm. Run these commands in PowerShell from the repository root.

1. Install dependencies:

   ```powershell
   npm --prefix backend install
   npm --prefix frontend install
   ```

2. Copy `backend/.env.example` to `backend/.env`. Set a random, stable `SESSION_SECRET` in that file so account sessions work. Set `GEMINI_API_KEY` to enable AI chat. Keep `.env` and API keys out of Git.

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

3. Seed the three lessons in the local database. This development seed also creates a demo account; choose a test password of 12–72 UTF-8 bytes. Run it only against a development database.

   ```powershell
   Set-Location backend
   node scripts/database.js migrate data/musaed.sqlite
   $env:MUSAED_SEED_PASSWORD = 'choose-a-test-password'
   node scripts/database.js seed data/musaed.sqlite
   Remove-Item Env:MUSAED_SEED_PASSWORD
   ```

4. Start the backend in that terminal:

   ```powershell
   npm run dev
   ```

5. Open a second terminal at the repository root and start the frontend:

   ```powershell
   npm --prefix frontend run dev
   ```

Open [http://localhost:5173](http://localhost:5173). The frontend proxies `/api` to the backend at [http://localhost:5000/api/health](http://localhost:5000/api/health).

## Checks

```powershell
node --test backend/tests
npm --prefix frontend run build
```

## Project docs and team workflow

- [MVP.md](MVP.md): product scope and learning journey.
- [API.md](API.md): frontend and backend interface.
- [DESIGN.md](DESIGN.md): visual guidelines.
- [Database design](docs/DATABASE_DESIGN.md): local data model and completion rules.
- [TASKS.md](TASKS.md): integration work and acceptance checks.
- [AGENTS.md](AGENTS.md): contributor rules.

Work on feature branches and open focused pull requests. The team leader reviews and approves PRs before they are merged into `main`.
