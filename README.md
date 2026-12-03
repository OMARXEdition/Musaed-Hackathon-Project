# AI Learning Platform
A gamified beginner-friendly AI tutorial for people of all ages. Hackathon starter: React + Vite frontend and Node.js + Express backend.

## Setup
Use Node.js 22.12+ (or a compatible newer LTS) and npm. Open two terminals from the repository root.

Terminal 1:
```sh
cd backend
npm install
npm run dev
```
Terminal 2:
```sh
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 and click Test backend connection. Backend health: http://localhost:5000/api/health. Copy backend/.env.example to backend/.env if configuring credentials. Never commit real keys. Vite proxies /api to port 5000 for local development.

## Team workflow
The team leader is listed in .github/CODEOWNERS. Enable main branch protection and required code-owner reviews in GitHub settings. Each developer creates a feature branch from updated main and opens a PR. The leader reviews before merging.

- Frontend 1: feature/homepage — onboarding and pages.
- Frontend 2: feature/tutorial-ui — interactive tutorial components.
- Backend 1: feature/ai-integration — AI services.
- Backend 2: feature/lesson-api — lesson routes and data.

## Project documentation
Read AGENTS.md, MVP.md, API.md, DESIGN.md, docs/DATABASE_DESIGN.md, TASKS.md, SKILLS.md and AI_MISTAKES.md before coding. Record confirmed AI mistakes and verification in AI_MISTAKES.md. Empty folders contain .gitkeep so Git tracks them.

## Integration status on main

The frontend is a health-check starter. The backend implements `/api/health`, the static lesson list and detail routes, and a basic Gemini-backed `/api/chat` that currently accepts only `message` and returns `{ "reply": "..." }`. Authentication, evaluation, and database-backed progress are not yet integrated on main. `MVP.md` and `API.md` describe the intended MVP; see `TASKS.md` for small PR assignments and acceptance checks. The chat service needs `GEMINI_API_KEY` in the backend environment.
