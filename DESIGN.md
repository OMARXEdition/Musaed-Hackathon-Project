# Design Guidelines

## Product and language

سند (Sanad) is an Arabic-first learning platform that helps beginners build confidence using artificial intelligence. Use clear, supportive Arabic in the interface, set Arabic document language and right-to-left direction, and preserve left-to-right direction for email addresses and other Latin identifiers. Keep navigation, focus order, and validation understandable with a keyboard and assistive technology.

## Visual identity — Soft Blue

- Main background: `#F5F8FC`
- Secondary background: `#E1EBF7`
- Borders and accents: `#B5CBE8`
- Secondary interactive elements: `#547EAD`
- Primary buttons and headings: `#294B72`

Use clean, minimal styling, accessible Arabic typography, readable contrast, subtle borders, and comfortable spacing. Responsive layouts must remain usable on mobile and desktop. Avoid excessive gradients, glows, decorative sparkles, promotional slogans, and decoration that competes with the learning task.

## Authentication

- Make email and password the only account fields, in line with `API.md`; do not request or persist a username.
- Default to the login view. Center one responsive, opaque form card horizontally and vertically on a full-screen `#F5F8FC` background. Place the supplied سند logo image above the heading, crop its excess white margins in the asset, and center it. Use “تسجيل الدخول إلى سند” for login and “إنشاء حساب في سند” for registration.
- Place the account-mode button at the physical top-left of the viewport, including in RTL layouts. It offers account creation in login mode and login in registration mode. Do not place a second account-switch link below the card.
- Initially show the email field only. After a valid email is entered and the user presses Enter or the next button, reveal the password field below it. Expand the card with a subtle height and fade transition of about 300 ms, then focus the password input. Keep email visible and editable.
- Include accessible labels, password visibility control, keyboard focus indicators, and inline Arabic validation. Show validation errors after the field is touched or submission is attempted. Respect reduced-motion preferences and prevent clipping or horizontal overflow on narrow screens.
- Use `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me` as documented in `API.md`. Send only email and password and include the HTTP-only session cookie with requests. Restore the session through `/me`; never put passwords, session IDs, or bearer tokens in local storage.
- Present loading, unavailable-service, invalid-credential, duplicate-email, and retry states in Arabic. Prevent duplicate submissions. Show authenticated success only after the API confirms it. Until the backend endpoints are available, explain that the service cannot be reached and do not simulate a successful account.
- Keep the existing discreet local backend health utility available for development.

## Robot mascot

- Use the supplied blue robot artwork as a cropped PNG with its original rounded head, blue shading, face, proportions, and chest symbol intact. Remove only the edge-connected black background so the artwork sits naturally over the Soft Blue page.
- Keep the artwork at approximately 96 px tall on desktop. Track the pointer with two independently moving cyan eyes that match the original terminal eyes; keep the image itself as the mascot artwork rather than recreating it as SVG.
- On wider screens, move the complete mascot smoothly across the background in alternating left-to-right and right-to-left journeys. Vary the vertical path, use a gentle body bob to suggest walking, pause briefly, and change direction.
- Layer the mascot behind the opaque login card. On some journeys it passes behind the card and is naturally hidden, then emerges from the other side without teleporting. Occasionally pause near a card edge for a restrained peekaboo effect.
- The mascot must have `pointer-events: none`, stay within the viewport, and never cover or intercept form controls. Hide it on narrow mobile layouts. Respect reduced-motion settings by stopping autonomous movement and eye motion.
## Dashboard and learning handoff

- Use the same Arabic-first RTL layout, Soft Blue palette, responsive spacing, accessible focus, and clear language as authentication.
- Load the lesson catalog from `GET /api/lessons` and authenticated progress from `GET /api/progress`. Show the three documented lessons, completed and remaining counts, and the actual completion percentage returned by the API. Do not invent progress or mark a lesson complete from a client-only action.
- Provide clear start or resume actions and logout. Include loading, empty, error, and retry states. Logout must use the API and return to the unauthenticated view only after the request succeeds.
- Coordinate lesson opening with the mission UI owner. The dashboard may provide a navigation callback or handoff, but must not duplicate the mission interaction, quiz, feedback, or completion screens defined for the mission experience.

## Other screens

Use consistent Arabic-first navigation, the approved palette, responsive layouts, and accessible controls across the homepage, onboarding, lesson selection, interactive tutorial, challenge, and completion screens. Keep gamification such as progress bars within MVP scope and subordinate to learning clarity.
