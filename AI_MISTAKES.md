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

### MISTAKE-005 — The chat composer lost keyboard access

- Date: 2026-12-03
- Affected files: `frontend/src/index.css`, `frontend/src/pages/ChatPage.jsx`
- Status: Fixed
- Root cause: Only the active chat used the short-height layout. Keyboard activation also disabled the focused send button without moving focus.
- Prevention: Check both chat states at keyboard-sized heights and return focus to the input when a keyboard user sends with the button.
- Verification: The first composer fit a 320 × 250 mobile viewport. Pressing Enter on the focused send button sent the message and returned focus to the input.
- Welcome screen follow-up: The added heading and hint space clipped the demo label at 320 × 250. The tightened spacing was verified with both the send button and demo label within the viewport.

### MISTAKE-006 — Retrying an older message moved the conversation to the bottom

- Date: 2026-12-03
- Affected file: `frontend/src/pages/ChatPage.jsx`
- Status: Fixed
- Root cause: Every reply or status update forced the transcript to its bottom.
- Prevention: Scroll to a new submission and follow subsequent updates while the reader is near the bottom.
- Verification: After a forced send failure and five later turns, retrying the older message kept its reply in view.

### MISTAKE-007 — The circuit background exposed the logo's white canvas

- Date: 2026-12-03
- Affected file: `frontend/src/index.css`
- Status: Fixed
- Root cause: The new isolated stacking context separated the logo's multiply blend from the page background.
- Prevention: Give the isolated chat shell its own Soft Blue background and compare logo-corner pixels with the surrounding page after layering changes.
- Verification: The sampled logo corner and adjacent page background differ by at most three levels per RGB channel in Chromium.

### MISTAKE-008 — Landscape phones used the desktop hint placement

- Date: 2026-12-03
- Affected file: `frontend/src/index.css`
- Status: Fixed
- Root cause: The hint relied on viewport width alone to choose the mobile layout.
- Prevention: Check coarse-pointer touch layouts in portrait and landscape.
- Verification: At 844 × 390 on an emulated touch device, the hint sits below the robot.

### MISTAKE-009 — The welcome tip disappeared between rotations

- Date: 2026-12-03
- Affected file: `frontend/src/components/WelcomeTip.jsx`
- Status: Fixed
- Root cause: The tip hid after eight seconds while a separate interval waited 60 seconds for the next one, leaving a 52-second gap.
- Prevention: Check continuous visibility in the real preview and use a controlled timer to check every transition, the loop, and cleanup.
- Verification: Idle Chromium showed tips 1, 2, and 3 on arrival and at roughly eight and 16 seconds. Controlled tests verified all ten tips and the return to tip 1.

### MISTAKE-010 — Browser check assumed the default Chromium executable was installed

- Date: 2026-12-03
- Affected check: Local homepage browser verification
- Status: Fixed
- Root cause: The cached Playwright package expected a Chromium revision missing from the local browser cache.
- Prevention: Confirm the browser executable exists before running checks with cached Playwright. Use a verified installed executable or install the matching browser for the runner.
- Verification: The browser launched with the installed Chromium executable and ran the viewport and keyboard checks.

### MISTAKE-011 — Switching from mouse to touch left the mascot gaze offset

- Affected file: `frontend/src/components/robotScene.js`
- Status: Fixed
- Root cause: The gaze handler ignored touch and pointer-capability changes after recording a mouse target.
- Prevention: Reset pointer-driven animation targets when the input type or pointer capability changes.
- Verification: Replay a mouse move followed by a touch event on the same page and check that the gaze returns to neutral.

### MISTAKE-012 — The browser auth check used the wrong allowed origin

- Date: 2026-12-03
- Affected check: Browser verification of login through a Vite proxy
- Status: Fixed
- Root cause: The test frontend ran on a separate port while the backend allowed the default frontend origin. The proxy forwarded its target host, so the session router rejected the request before checking credentials.
- Prevention: Set the test backend's `FRONTEND_ORIGIN` to the actual browser origin when using a dedicated proxy port.
- Verification: The configured browser test returned 401 for invalid credentials, restored a valid session after refresh, and returned 401 again after logout.

### MISTAKE-013 — The merged motion reset introduced chat transitions

- Date: 2026-12-03
- Affected file: `frontend/src/pages/ChatPage.css`
- Status: Fixed
- Root cause: The shared reduced-motion rule set a nonzero duration without limiting the transition property. The outgoing tip therefore received a visibility transition in reduced-motion mode.
- Prevention: Disable transition properties in the chat when reduced motion is requested and test both the incoming and outgoing tip layers.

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
