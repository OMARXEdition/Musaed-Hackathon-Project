# AI Mistakes and Lessons Learned

Read before each task. Record confirmed mistakes, root causes, fixes and concrete prevention checks. Do not include credentials or private data. Preserve useful lessons and consolidate duplicates.

## Confirmed mistakes

### MISTAKE-001 — Browser check assumed the default Chromium executable was installed

- Date: 2026-12-03
- Affected check: Local homepage browser verification
- Status: Fixed
- Root cause: The cached Playwright package expected a Chromium revision missing from the local browser cache.
- Prevention: Confirm the browser executable exists before running checks with cached Playwright. Use a verified installed executable or install the matching browser for the runner.
- Verification: The browser launched with the installed Chromium executable and ran the viewport and keyboard checks.

### MISTAKE-002 — Switching from mouse to touch left the mascot gaze offset

- Affected file: `frontend/src/components/robotScene.js`
- Status: Fixed
- Root cause: The gaze handler ignored touch and pointer-capability changes after recording a mouse target.
- Prevention: Reset pointer-driven animation targets when the input type or pointer capability changes.
- Verification: Replay a mouse move followed by a touch event on the same page and check that the gaze returns to neutral.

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
