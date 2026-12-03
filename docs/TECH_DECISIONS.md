# Technical Decisions & Architecture Log (Musaed Backend)

This document records the tools and libraries chosen for the Musaed backend, along with the engineering and hackathon-MVP rationale for each choice.

---

## 1. Database: SQLite (`better-sqlite3`)
- **Choice:** SQLite stored as a local database file (`backend/data/musaed.db`), accessed via `better-sqlite3`.
- **Why we chose it:**
  - **Zero-Config Speed:** Fits a 5-hour hackathon timeline without spending time provisioning or debugging external database servers.
  - **Demo Reliability:** Works 100% locally without depending on internet stability during live judging.
  - **Relational Integrity:** Supports real SQL tables (`users`, `user_progress`) and `UNIQUE` email constraints as required by `MVP.md`.
  - **Security Compliance:** Enforces parameterized queries (`?` placeholders) to prevent SQL injection, directly satisfying `MVP.md` Section 8.
- **Alternatives considered:** PostgreSQL (Supabase/Neon) or MongoDB Atlas — postponed for MVP to avoid network/setup overhead unless cloud persistence is required later.

## 2. Password Hashing: `bcryptjs`
- **Choice:** `bcryptjs` (salted adaptive bcrypt hashing).
- **Why we chose it:**
  - **Security Compliance:** Satisfies `MVP.md` requirements ("Never store plain-text passwords" and "Use an established authentication library and secure password hashing").
  - **Cross-Platform Reliability:** Pure JavaScript implementation avoids native C++ build tool errors on team members' Windows machines.

## 3. Session Management: `jsonwebtoken` (JWT)
- **Choice:** Stateless JSON Web Tokens (`JWT`) signed with a server-side `JWT_SECRET`.
- **Why we chose it:**
  - **Clean Frontend/Backend Separation:** Integrates cleanly with the React + Vite frontend over REST (`/api/*`) without server-side session store complexity.
  - **Route Protection:** Enables lightweight Express authentication middleware to protect user-specific dashboard and progress endpoints (`MVP.md` Section 5.1 & 5.5).

## 4. AI Integration: Native Node.js `fetch` + `dotenv`
- **Choice:** Built-in `fetch` (Node.js 22+) with `dotenv` (already included in `backend/package.json`).
- **Why we chose it:**
  - **Minimal Dependencies:** Complies with `AGENTS.md` and `MVP.md` ("Do not introduce new dependencies unnecessarily").
  - **Secret Protection:** Keeps `AI_API_KEY` and `JWT_SECRET` strictly in server-side environment variables, never exposed to `VITE_*` frontend variables.
  - **Provider Flexibility & Reliability:** `backend/services/aiService.js` supports both Gemini (`AI_PROVIDER=gemini`) and OpenAI (`AI_PROVIDER=openai`), enforces request timeouts via `AbortController`, validates input length, and safely extracts structured Arabic JSON.

## 5. User Progress Persistence (`user_progress` table)
- **Choice:** Relational `user_progress` table linked to `users(id)` via foreign key and protected by `requireAuth` middleware.
- **Why we chose it:**
  - **Data Isolation:** Satisfies `MVP.md` Section 5.5 ("Associate each progress record with its authenticated user" and "Prevent unauthorized access to other users' data").
  - **Idempotent Updates:** Uses `ON CONFLICT(user_id, mission_id) DO UPDATE` so replaying missions safely preserves the highest score.

## 6. Database Schema Alignment (`DATABASE_DESIGN.md` for API v1.1)
- **Choice:** Standard SQL 3-table design (`users`, `lessons`, `user_progress`) documented before final code migration.
- **Why we chose it:**
  - **Scope Control:** Matches the Team Leader's API v1.1 proposal (3 core entities only) and avoids storing AI chat logs per `MVP.md` privacy rules.
  - **Engine Portability:** Standard SQL allows running on SQLite immediately while remaining easy to migrate to PostgreSQL if the team confirms it.
  - **Conflict Prevention:** Documents differences between local prototypes and `API.md v1.1` before final frontend integration.

## 7. Lesson-Aware `/api/chat` & `/api/evaluate` (Mohammed's AI Scope)
- **Choice:** Authenticated REST endpoints in `backend/routes/ai.js` + `backend/controllers/aiController.js` backed by `aiService.js` and `progressService.js`.
- **Why we chose it:**
  - **Bounded & Backend-Owned Scoring:** `evaluatePrompt` clamps AI scores to `[0, 100]` and enforces the passing threshold (`>= 60`) on the server so neither the LLM nor the frontend can spoof completion.
  - **Idempotent Progress Write:** On pass, `aiController.handleEvaluate` writes to `user_progress` using `ON CONFLICT(user_id, lesson_id) DO UPDATE` with `req.user.id` from the session, preventing duplicate records.
  - **Graceful Provider Failure Handling:** Missing keys, provider HTTP errors, invalid JSON, and `15s` timeouts return clean Arabic `503` `{ error }` responses without exposing stack traces or secrets.

## 8. Frontend Homepage & Soft Blue Visual System (`frontend/src/`)
- **Choice:** Pure CSS custom properties anchored strictly to the **Soft Blue** palette (`#F5F8FC`, `#E1EBF7`, `#B5CBE8`, `#547EAD`, `#294B72`) with bilingual `AR (RTL) / EN (LTR)` switching in `HomePage.jsx` + `homeContent.js`.
- **Why we chose it:**
  - **Visual Consistency & Trust:** Soft Blue communicates clarity, calm focus, and accessibility across Kids, Teens/Adults, and Seniors without generic purple AI gradients or heavy glassmorphism.
  - **Zero Extra Dependencies:** Built with standard React + Vite + CSS (no Tailwind/UI framework bloat), keeping the MVP lightweight and fast to customize.
  - **Outcome-Oriented UX:** Calm, spacious Soft Blue layout with generous whitespace (`96px` section padding), fewer focused cards, rich SVG audience illustrations (`AudienceIllustrations.jsx`), an interactive stepping-stone `JourneyMap.jsx`, and an `A+` Comfortable Reading Mode toggle for kids and seniors alike. Login remains on its own dedicated page.
  - **Typography & Depth:** Uses `IBM Plex Sans Arabic` paired with `Plus Jakarta Sans`, subtle Soft Blue frosted-glass cards (`backdrop-filter: blur`), luminous Sanad Brand Gradient accents (`#294B72 -> #1D84C6 -> #2CC8B8` matched to `sanad-logo.png`), gradient SVG illustrations (`AudienceIllustrations.jsx`), an interactive 2-column age-group showcase card, entry logo scale reveal, `IntersectionObserver` staggered scroll-reveal animations, and `prefers-reduced-motion` support. The redundant top navbar was removed so the homepage opens directly into the spacious hero.
