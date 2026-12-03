# Musaed MVP Integration Plan

> **For agentic workers:** Use the project instructions in `AGENTS.md`, `MVP.md`, `API.md`, and `docs/DATABASE_DESIGN.md`. Make one focused feature branch and PR per task. The team leader approves every PR.

**Goal:** Deliver the authenticated, Arabic-first, three-lesson user journey with database-backed progress.

**Architecture:** Express owns the API, session authentication, SQLite data access, and AI calls. React uses the documented JSON endpoints and sends the HTTP-only session cookie. Ammar's shared progress service is the only database writer for lesson completion.

**Tech stack:** Existing React/Vite frontend and Node/Express backend; SQLite for the MVP. Do not add dependencies without team leader approval.

**Specs:** `MVP.md`, `API.md` v1.2, `DESIGN.md`, and `docs/DATABASE_DESIGN.md`.

## Global constraints

- IDs `1`, `2`, and `3` mean Understanding AI, Writing and Improving Prompts, and AI Safety and Critical Thinking.
- Email and password are the only account form fields. Sessions use an HTTP-only cookie and a persistent server-side store.
- Lessons `1` and `2` pass at a backend-validated score of at least `70`; lesson `3` passes only with the correct safety answer.
- Never commit secrets, the SQLite database file, or AI conversation data. Keep provider credentials on the backend.
- Deploy the frontend and API from the same site for the MVP; use the existing Vite proxy locally. Review cookie settings before any cross-site deployment.
- Work through PRs into protected `main`; do not merge automatically. Review the merged code and behavior on `main`.

## Review focus

- Two accounts must never see or change each other's progress.
- A failed evaluation, wrong quiz answer, or database write error must never claim completion.
- Repeated passing submissions must leave one progress row per user and lesson.
- Cookies must work across the configured frontend origin without exposing a bearer token to JavaScript.
- Missing or failed Gemini calls must produce a useful Arabic error without leaking provider details.

## Small PR assignments

### PR 1 — SQLite schema, lesson data, and progress service

**Owner:** Ammar. **Depends on:** this contract being approved. **Scope:** SQLite schema, seed or migrate the three records from the existing `backend/data/lessons.json`, a shared progress service, the database-file ignore rule, and focused tests. Preserve the merged lesson read routes and their JSON shapes. Do not add auth or AI routes.

**Interface:** provide one operation such as `completeLesson(userId, lessonId, score)` that validates IDs and score, upserts one completed row, preserves first completion time, and returns the stored result.

**Acceptance checks:**

- [ ] Fresh database has normalized unique user email, lesson IDs `1`–`3` matching the merged catalog, and a unique `(user_id, lesson_id)` progress key.
- [ ] Foreign keys are enforced; two users' progress stays separate.
- [ ] Repeating `completeLesson` leaves one row and never lowers the score.
- [ ] The SQLite file is ignored by Git, and tests use a disposable database.

### PR 2 — Registration, login, and cookie sessions

**Owner:** Ammar. **Depends on:** PR 1. **Scope:** auth routes, middleware, persistent session store, and auth tests. Use an established authentication and password-hashing library approved by the team leader.

**Acceptance checks:**

- [ ] Register, login, logout, and `/api/auth/me` match `API.md` with email/password only and Arabic errors.
- [ ] Duplicate normalized email is rejected; no password or hash appears in responses or logs.
- [ ] Session cookie is HTTP-only, `SameSite=Lax`, and `Secure` in production; logout and expiry invalidate it.
- [ ] Protected endpoints return 401 without a valid session; cross-origin cookie and CSRF behavior are checked.

### PR 3 — Progress API and safety quiz

**Owner:** Ammar. **Depends on:** PRs 1–2. **Scope:** `GET /api/progress` and the lesson-3 `POST /api/progress/complete` route. Both lesson read routes are already on `main`; preserve their behavior when moving lesson data to SQLite.

**Acceptance checks:**

- [ ] The existing lesson list and detail endpoints still expose the three fixed IDs and Arabic content; unknown ID still returns 404.
- [ ] Progress is derived from the authenticated user and returns the documented shape and percentage.
- [ ] Only lesson `3` accepts a safety answer; a wrong answer writes nothing and a correct answer writes score `100` through the shared service.
- [ ] Repeated correct answers are idempotent; another user's ID in the request cannot select their progress.

### PR 4 — Align the existing Gemini chat route

**Owner:** Muhamed. **Depends on:** PRs 1–2. **Scope:** current `backend/routes/chat.js` and `backend/services/gemini.js`; reuse the existing server route structure.

**Acceptance checks:**

- [ ] `POST /api/chat` requires a session and validates `lessonId` `1` or `2`, `message`, and optional `context`.
- [ ] Response has `reply`, `learningTip`, and `suggestedActions` as documented; a chat reply never marks a lesson complete.
- [ ] Missing key, timeout, malformed provider reply, and invalid input return documented Arabic errors.
- [ ] Provider request contains no email, user ID, password, or session cookie.

### PR 5 — Prompt evaluation and progress handoff

**Owner:** Muhamed. **Depends on:** PRs 1–2. **Scope:** `POST /api/evaluate`, AI evaluation logic, and tests. Call Ammar's shared progress service; do not duplicate SQL or progress rules.

**Acceptance checks:**

- [ ] Only lesson `1` or `2` can be evaluated; score is validated as an integer from `0` to `100`.
- [ ] Score `69` fails with `nextLevel: null` and no write; score `70` passes and writes before success is returned.
- [ ] Repeated passes are idempotent; a database failure returns an error rather than `success: true`.
- [ ] Feedback is supportive Arabic and matches the documented response fields.

### PR 6 — Email/password UI and dashboard

**Owner:** Abdullah. **Depends on:** PRs 2–3 for live integration. **Scope:** responsive Arabic RTL registration/login and dashboard, shared API client, and UI checks. The visual shell can be prepared with mocks before backend merge.

**Acceptance checks:**

- [ ] Forms have email and password only, accessible labels, keyboard focus, validation, and password visibility.
- [ ] Requests include session cookies; refresh uses `/api/auth/me`, and logout clears the authenticated view.
- [ ] Failed or unavailable auth does not show a successful account; dashboard uses real progress from the API.
- [ ] Mobile and desktop layouts use the Soft Blue design and readable Arabic RTL text.

### PR 7 — Three mission screens and complete journey

**Owner:** Anas. **Depends on:** PRs 3–6. **Scope:** mission UI, examples, hints, feedback, safety quiz, progress refresh, and completion screen.

**Acceptance checks:**

- [ ] A new user can complete lessons `1`, `2`, and `3` in order using live endpoints.
- [ ] Chat practice alone does not mark lesson `1` complete; only a passing evaluation does.
- [ ] Wrong answers and failed evaluations keep the lesson incomplete; completed lessons survive logout/login.
- [ ] Loading, retry, copy reply, mobile layout, and keyboard navigation are checked.

## Integration review on `main`

After each approved PR merges, the team leader updates local `main` with `git pull --ff-only origin main`, inspects the merged files, and runs that PR's acceptance checks against `main`. Branch descriptions and PR claims are not evidence of integrated behavior. Before the demo, run the complete register → login → three lessons → logout → login → resume journey for two separate users; verify database persistence, error paths, and mobile/keyboard behavior. Record actual commands and results in the PR or `AI_MISTAKES.md` when a confirmed issue is found.

**Observed `main` baseline (2026-12-03, commit `1cedf28`):** The frontend is a health-check starter. Its `npm run build` passed on the preceding main commit; backend syntax checks and lesson JSON parsing passed on `1cedf28`. Local HTTP checks on `1cedf28` returned 200 for health, 200 for the lesson list with IDs `1,2,3`, 200 for lesson `1`, 404 for an unknown lesson, and 404 for auth and progress. Earlier checks with `GEMINI_API_KEY` unset returned 400 for an empty chat request and 503 for a valid chat request. No live Gemini request or end-to-end authenticated journey was tested. The documentation branch changes no backend or frontend code.
