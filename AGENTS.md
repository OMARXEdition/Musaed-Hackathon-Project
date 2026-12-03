# AI Agent Instructions

## Before each task
Read `README.md`, `MVP.md`, `API.md`, `DESIGN.md`, `docs/DATABASE_DESIGN.md`, `TASKS.md`, `SKILLS.md`, and `AI_MISTAKES.md`. Inspect the relevant code before editing.

## Scope and structure
- Change only what the user requested and the files needed to make it work. Ask before expanding scope. Preserve unrelated work and skip unrelated refactors, renames, and formatting.
- Use `camelCase` for new JavaScript variables and functions and `PascalCase` for React components. Preserve existing public names and API field names.
- Follow existing folders and reuse code. Keep frontend pages, reusable components, and API calls in `pages/`, `components/`, and `services/`. Keep backend HTTP handling in routes or controllers, business logic in services, and static data in `data/`.
- Follow `DESIGN.md` across all frontend screens. Reuse shared styles and components for colors, typography, spacing, and controls. Add shared styles when a design value is needed in multiple places.
- Use Arabic for user-facing text. For frontend changes, verify right-to-left layout at a mobile viewport width.
- Keep changes readable and focused on the MVP. Get approval before changing dependencies or the stack.

## API and secrets
- Read the latest approved `API.md` before changing either side of an API. If the branch has an older copy, check the version on `origin/main`. Get team leader approval before changing the contract.
- Keep secrets in backend environment variables. Never put secrets in `VITE_` variables, commit them, or include them in reports.

## Git
Before editing, confirm the assigned feature branch and run `git status --short`. Stage only files needed for the task. Keep commits and PRs focused. All PRs require team leader approval. Never push directly to `main` or merge automatically.

## Completion
- Check imports, dependencies, syntax, runtime behavior, and integration as applicable. Run relevant tests and checks from `AI_MISTAKES.md`.
- For each changed API endpoint, verify the documented HTTP status and JSON shape for a successful request and a relevant error.
- Record confirmed new mistakes and prevention steps in `AI_MISTAKES.md` without credentials.
- Report changed files, checks actually run, known issues, and dependency changes.
- Review merged files and behavior on an updated local `main` branch; do not infer integration from branch or PR descriptions.
