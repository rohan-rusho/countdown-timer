# Countdown Timer ⏳

A free, no-sign-up countdown timer. Pick any date and time — or tap a quick
preset (1 hour, 1 day, 1 week, New Year) — and watch days, hours, minutes and
seconds tick down live, with a progress bar and a celebration when the clock
hits zero.

## Features

- **Any target** — `datetime-local` picker for any future date and time
- **Quick presets** — 1 hour, 1 day, 1 week, New Year
- **Live ticking** — days / hours / minutes / seconds update every second
- **Progress bar** — shows how much of the wait is already over
- **Done state** — celebration banner + confetti when the countdown finishes
- **Persistent** — your countdown survives a closed tab (localStorage)
- **Shareable** — copy a link (`?target=…`) that starts the same countdown
- **Hero mini-countdown** — always counting down to New Year
- Responsive, keyboard-friendly, `aria-live` results, `prefers-reduced-motion` respected

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

No build step, no dependencies — just open `index.html` (or serve it, so the
shared-link feature works with a proper URL).

## Deploy

Static site — drop the folder on any static host (GitHub Pages, Netlify,
Vercel, or any web server). The only external dependency is Google Fonts.
