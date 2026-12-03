# AI Mistakes and Lessons Learned

Read before each task. Record confirmed mistakes, root causes, fixes and concrete prevention checks. Do not include credentials or private data. Preserve useful lessons and consolidate duplicates.

## Confirmed mistakes
### MISTAKE-001 — Conflicting MVP contracts across docs
- Date: 2026-12-03
- Developer: Codex and earlier AI-assisted documentation drafts
- Affected files: `DESIGN.md`, `SKILLS.md`, `MVP.md`, `API.md`, `docs/DATABASE_DESIGN.md`, `README.md`
- Status: Fixed in `docs/mvp-contract-alignment`; awaiting review and merge
- Mistake: The login design requested a username while the API required email/password only. Progress was described as both localStorage and database-backed, and the database/session draft left SQLite versus PostgreSQL and JWT versus HTTP-only cookies unresolved. Some documentation described branch-only code as if it were integrated.
- Root cause: Separate feature documents and branch proposals were not reconciled against merged `main` and a single approved MVP contract.
- Correct solution: Confirm one contract in `MVP.md`, `API.md`, and `docs/DATABASE_DESIGN.md`; align design and skills guidance; track integration gaps and PR owners in `TASKS.md`.
- Prevention rule: Before implementation or status reporting, update and inspect `main`, compare all affected docs, and verify the merged code and behavior rather than relying on branch descriptions.
- Verification / regression test: Review `git diff --check`, parse JSON examples in `API.md`, search the docs for conflicting terms, and run acceptance checks on updated `main` after each merge.

### MISTAKE-002 — Gemini model returned 503
- Status: Fixed for the tested prompts.
- Cause: Gemini 3.1 Flash-Lite returned `503 UNAVAILABLE` for both sample prompts with the configured key.
- Fix: Switched chat to Gemini 3.5 Flash-Lite, which answered both prompts with the same key.
- Prevention: When diagnosing chat 503s, check the upstream status without logging prompts or credentials. Verify two distinct prompts through `POST /api/chat` when changing models.

### MISTAKE-003 — Duplicate session middleware across parallel branches
- Date: 2026-12-03
- Developer: Codex chat branch and parallel progress branch
- Affected files: `backend/routes/auth.js`, `backend/server.js`, `backend/middleware/authSession.js`, `backend/middleware/session.js`
- Status: Fixed on `feature/authenticated-chat-journey` after merging current `main`.
- Mistake: Both branches independently extracted session handling, producing merge conflicts and two competing middleware implementations.
- Root cause: The chat branch was based on `main` before progress introduced its shared session middleware.
- Correct solution: Use `backend/middleware/session.js` for auth, progress, and chat; remove the duplicate chat-branch middleware.
- Prevention rule: Fetch and integrate current `main` before finalizing a PR that changes shared authentication or server wiring.
- Verification / regression test: Run all backend tests and the frontend build after merging `main`; check for conflict markers and one shared session middleware import.

## Entry template
### MISTAKE-XXX — Short description
- Date:
- Developer:
- Affected files:
- Status: Open / Fixed
- Mistake:
- Root cause:
- Correct solution:
- Prevention rule:
- Verification / regression test:
