# Design Guidelines

## Vision
سند (Sanad) is an Arabic-first, friendly AI learning platform for people of all ages. Arabic is the default interface language; pages set `lang="ar"` and use right-to-left direction. Keep email addresses and other inherently left-to-right values explicitly LTR.

## Visual identity — Soft Blue
- Main background: `#F5F8FC`
- Secondary background: `#E1EBF7`
- Borders and accents: `#B5CBE8`
- Secondary interactive elements: `#547EAD`
- Primary buttons and headings: `#294B72`
- Keep styling clean and minimal, with accessible typography, clear contrast, subtle borders, and comfortable spacing.
- Design responsive layouts that remain readable and usable on mobile and desktop.

## Rules
- Use readable text, large buttons, accessible contrast and keyboard navigation.
- Use simple language, responsive layouts and reusable components.
- Provide clear instructions, progress and positive feedback.
- Avoid unnecessary animations and visual complexity.

## Screens
Homepage, onboarding, level selection, interactive tutorial, challenge, completion.

### Login and onboarding (MVP)
- Center the registration form horizontally and vertically on a full-screen `#F5F8FC` background. Use a responsive, restrained form card with comfortable spacing and clear Arabic typography.
- Use progressive registration: show email first; after a valid email and pressing Enter or “التالي”, reveal the username and focus it; after a valid username and the same action, reveal the password and focus it. Keep revealed fields visible and editable. Offer an email/password login view for existing accounts.
- Provide a password visibility toggle. Display validation only after a field is touched or an attempt is made. Keep email entry explicitly LTR within the RTL interface.
- Keep username as local onboarding data only. The agreed registration API accepts email and password, so do not persist username or change the API contract without team approval.
- Mark form submission as a demo until authentication integration is ready. Preserve the starter backend health check through a discreet local utility control.
- When fields are revealed, keep the form centered and responsive. The mascot's movement boundary must recalculate around the expanded form so it remains clear of the form and interactive controls.

### Robot mascot
- Use an original 32 × 32 SVG pixel grid scaled to approximately 96 px tall. Match the reference with a rounded, stepped head, compact body, dark outlines, subtle block-shaded blues, and expressive cyan-like terminal eyes made from the approved light blues.
- Use the approved Soft Blue palette. Keep the character flat and pixelated; avoid smooth curves, gradients, and glowing effects.
- Place it in the open background beside the centered login card on wider screens; hide it when space is too narrow to preserve the form layout.
- Keep each eye, arm, and leg independently controllable. Let the character roam horizontally and vertically around the background, stay within the viewport, and route around the login form without intercepting input.
- Animate alternating arms and legs while walking. Have the character pause to rest occasionally, then choose a new direction. Respect reduced-motion preferences and hide it on narrow mobile layouts.

### Visual restraint
- Avoid excessive gradients, glows, decorative sparkles, and promotional slogans.
- Prefer simple layouts and purposeful decoration that supports the learning experience.

## Brand and Arabic interface
- Use the name سند (Sanad) in the interface. Write all user-facing interface text in clear, accessible Arabic and keep the document language and direction set to Arabic/RTL.
- Preserve the approved Soft Blue palette: main background `#F5F8FC`, secondary background `#E1EBF7`, borders and accents `#B5CBE8`, secondary interactive elements `#547EAD`, and primary buttons/headings `#294B72`.
- Keep visual styling clean and minimal, with readable typography, accessible contrast, subtle borders, visible keyboard focus, comfortable spacing, and responsive mobile/desktop layouts.

## Gamification
Levels, progress bars, experience points and achievement badges, where feasible within MVP scope.
