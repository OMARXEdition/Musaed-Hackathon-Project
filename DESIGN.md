# Design Guidelines

## Vision
A friendly, gamified AI learning platform for people of all ages.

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
- Center the login form horizontally and vertically on a full-screen `#F5F8FC` background. Use one responsive, restrained form card with comfortable spacing.
- Keep the form to username, email, and password with a password visibility toggle. Show field validation errors only after that field is touched or the form is submitted.
- Use the approved blue palette, simple labels, subtle borders, and visible keyboard focus.
- Mark form submission as a demo until the backend team agrees on an authentication contract. Preserve the starter backend health check through a discreet local utility control.

### Robot mascot
- Use an original 32 × 32 SVG pixel grid scaled to approximately 96 px tall. Match the reference with a rounded, stepped head, compact body, dark outlines, subtle block-shaded blues, and expressive cyan-like terminal eyes made from the approved light blues.
- Use the approved Soft Blue palette. Keep the character flat and pixelated; avoid smooth curves, gradients, and glowing effects.
- Place it in the open background beside the centered login card on wider screens; hide it when space is too narrow to preserve the form layout.
- Keep each eye, arm, and leg independently controllable. Let the character roam horizontally and vertically around the background, stay within the viewport, and route around the login form without intercepting input.
- Animate alternating arms and legs while walking. Have the character pause to rest occasionally, then choose a new direction. Respect reduced-motion preferences and hide it on narrow mobile layouts.

### Visual restraint
- Avoid excessive gradients, glows, decorative sparkles, and promotional slogans.
- Prefer simple layouts and purposeful decoration that supports the learning experience.

## Gamification
Levels, progress bars, experience points and achievement badges, where feasible within MVP scope.
