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
