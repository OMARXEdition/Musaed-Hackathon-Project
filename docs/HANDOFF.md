# Session Handoff — Sanad (سند) Hackathon Project

Read this file alongside `MVP.md`, `AGENTS.md`, `API.md`, `docs/TECH_DECISIONS.md`, and `docs/DATABASE_DESIGN.md` when starting a new chat.

---

## 1. Developer & Branch
- **Developer:** Mohammed (`mohammed` branch off `main` in `OMARXEdition/Musaed-Hackathon-Project`).
- **Brand:** **سند | Sanad** (formerly Musaed).
- **Color Palette (Soft Blue):** `#F5F8FC` (ice bg), `#E1EBF7` (soft surface), `#B5CBE8` (sky border), `#547EAD` (primary blue), `#294B72` (navy text/accent).

## 2. Assigned Scope (Mohammed)
1. **Backend — AI Integration (`Muhamed — AI`):**
   - `POST /api/chat` (authenticated, lesson-aware, returns `{ reply, learningTip, suggestedActions }`).
   - `POST /api/evaluate` (authenticated, bounded score `0–100`, Arabic educational feedback, provider failure handling `503`, idempotent `user_progress` write on pass).
   - Keep `AI_API_KEY` and `JWT_SECRET` strictly in `backend/.env` (never in `VITE_*`).
  2. **Frontend — Homepage (`frontend/src/pages/HomePage.jsx`):**
     - Calm, spacious Soft Blue homepage (`#F5F8FC`, `#E1EBF7`, `#B5CBE8`, `#547EAD`, `#294B72`) enriched with the Sanad Brand Gradient (`#294B72 -> #1D84C6 -> #2CC8B8`), generous whitespace, transparent `sanad-logo.png`, `2s` entry logo scale animation, reliable staggered scroll-reveal animations, interactive 2-column age-group showcase card, detailed journey cards (`Kids 6–12`, `Teens & Adults 13–59`, `Seniors 60+`) with gradient SVG illustrations (`AudienceIllustrations.jsx`), and interactive `JourneyMap.jsx` with step navigation.
     - Redundant top navbar was removed so the homepage opens directly into the hero; Login/Register remains on its own standalone page.

## 3. Current Implementation Status
- **Backend (`backend/`):**
  - `data/db.js`: SQLite (`users`, `lessons` seeded with 3 MVP lessons, `user_progress` with `UNIQUE(user_id, lesson_id)`).
  - `services/aiService.js`, `controllers/aiController.js`, `routes/ai.js`: `/api/chat` and `/api/evaluate` implemented and tested.
  - `routes/auth.js` & `routes/progress.js`: Local prototype ready; coordinate with **Ammar** at merge time to avoid duplicate ownership per `API.md v1.1`.
  - Tests: `node --test tests/*.test.js` -> **19/19 passing** (mocked `fetch` for AI).
- **Frontend (`frontend/`):**
  - Built and verified via `npm run build` (`vite build` passing cleanly).
- **Documentation Rule:** Always add `// Why:` comments in code and update `docs/TECH_DECISIONS.md` on every architectural or tooling change.

## 4. Next Pending Steps
1. Push latest simplified homepage + `docs/HANDOFF.md` to `origin/mohammed` when ready.
2. Add real `AI_API_KEY` into `backend/.env` for live AI testing.
3. Compare and integrate with frontend Login page & Ammar's shared data layer once pushed.
