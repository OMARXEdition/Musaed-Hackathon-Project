# AI Agent Instructions

## Before each task
Read README.md, MVP.md, API.md, DESIGN.md, docs/DATABASE_DESIGN.md, TASKS.md, SKILLS.md and AI_MISTAKES.md. Inspect existing code and identify affected files.

## Development rules
- Follow existing architecture and reuse components and services.
- Make focused changes; do not overwrite unrelated work.
- Do not change dependencies, stack or API contracts without approval.
- Keep secrets on the backend in environment variables.
- Prioritize the MVP, readability and working functionality.

## Git
Work on assigned feature branches. Never push directly to main or merge automatically. All PRs require team leader approval. Use small focused commits and PRs.

## Completion
- Check imports, dependencies, syntax, runtime behavior and integration.
- Run relevant tests and checks from AI_MISTAKES.md.
- Record confirmed new mistakes and prevention rules in AI_MISTAKES.md.
- Report changed files, test results, known issues and dependencies.
- Never claim untested functionality works.
- Review merged files and behavior on an updated local main branch; do not infer integration from branch or PR descriptions.

## API coordination
Read API.md before changing any frontend/backend interface. Do not change contracts without team leader approval. Never expose provider secrets in VITE_ variables. Report tests actually run; document confirmed mistakes without credentials.
