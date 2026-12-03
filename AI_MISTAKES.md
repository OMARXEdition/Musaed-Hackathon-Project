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

### MISTAKE-003 — A successful build did not catch a missing JSX runtime import
- Status: Fixed in the frontend integration work.
- Affected files: `frontend/src/pages/LessonPage.jsx`, `frontend/src/pages/CompletionPage.jsx`.
- Cause: This Vite setup compiles JSX to `React.createElement`; importing hooks without the `React` binding built successfully but left the lesson screen blank at runtime.
- Fix: Import React in both pages and add a render test using the project's Vite transformation.
- Prevention: Build, render new pages, and open the actual page through its navigation before claiming frontend integration works. Confirm the preview processes serve the intended checkout.

## Entry template
### MISTAKE-005 — Tunnel origin blocked local login
- Status: Fixed in local session middleware.
- Cause: Setting FRONTEND_ORIGIN to the ngrok URL made the existing CSRF check reject localhost login requests with 403.
- Fix: Accept the two exact Vite loopback origins in development alongside the configured origin. Production retains its configured-origin restriction and cross-site requests stay blocked.
- Prevention: After enabling a tunnel, verify valid login and session restoration on both local and public origins; test untrusted origins and production behavior too.

### MISTAKE-004 — Chat screen kept using demo replies after integration
- Status: Fixed locally in the chat API connection work.
- Affected file: `frontend/src/pages/ChatPage.jsx`.
- Cause: The imported chat screen called `getDemoReply` instead of the existing backend API service.
- Fix: Call `sendChat`, show backend errors and remove demo labels. Keep the Gemini key on the backend.
- Prevention: Verify each visible chat screen sends a real API request and test distinct prompts through the backend. A working lesson chat does not verify a separate chat page.

## Entry template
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
