# AfterHours

Full-stack event discovery and ticket booking system built for the Incubyte TDD Kata.

[Live demo](https://afterhours-yashas.vercel.app/) · [Admin demo](https://afterhours-yashas.vercel.app/#admin) · [Setup & API guide](docs/setup-and-api.md) · [Test report](docs/test-report.md)

## Features

- Search and filter upcoming events by city, category, venue, date and price.
- JWT authentication, interactive seating, mock payment, persistent bookings, QR-verifiable PDF tickets and cancellation.
- Role-protected event and venue management, seat additions and an isolated recruiter admin dashboard.

**Stack:** React, TypeScript, Tailwind, Express, MongoDB Atlas, Three.js, Vercel.

## Quick start

Requires Node.js 22 and a MongoDB replica set.

```bash
git clone https://github.com/YashasHK-06/Event-Booking.git
cd Event-Booking
npm install
cp .env.example .env
npm run dev
```

Before starting, set `MONGODB_URI`, `MONGODB_DB` and a random `JWT_SECRET` (32+ characters) in `.env`. Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters) for local admin access. The frontend runs on port 5173 and Express on 3001. On Windows use `Copy-Item .env.example .env`. See the [setup and API guide](docs/setup-and-api.md) for all variables and endpoint examples.

For the original quantity-only booking contract, enable `ASSESSMENT_DIRECT_BOOKING=true` in local non-production evaluation only. Hosted booking requires mock checkout. Public event listings are converted to clearly labelled mock inventory in MongoDB. All upcoming events with available demo seats can be reserved after sign-in and mock checkout. No genuine tickets or admission are provided.

## Demo

Choose a sample event, register, complete mock payment and open My Tickets. For admin features, select **Explore as Demo Admin** in the [admin portal](https://afterhours-yashas.vercel.app/#admin). No personal admin credentials are needed. All payments and sample tickets are demonstrations. Scan a ticket's QR code to check its recorded booking status; cancelled tickets are reported as cancelled. Verification links contain signed codes, not customer details, and do not grant real admission.

## Screenshots

![Event catalogue](docs/screenshots/catalogue.jpg)

[Admin portal screenshot](docs/screenshots/admin-portal.jpg) · [Mobile screenshot](docs/screenshots/mobile-catalogue.jpg) · [Browser walkthrough screenshots](https://github.com/YashasHK-06/Event-Booking/actions/runs/48791249277/artifacts/16526555303)

## Tests

Run `npm test` and `npm run build`. CI provisions a disposable MongoDB replica set and runs the integration suite. The verified run [48811483946](https://github.com/YashasHK-06/Event-Booking/actions/runs/48811483946) passed 83 distinct automated tests, compilation and a Chromium browser walkthrough. Run `npm run test:coverage` with a disposable MongoDB replica set to reproduce the V8 report. See [hardening notes](docs/assessment-hardening.md) for recorded red/green evidence and reviewer walkthrough. See the [test report](docs/test-report.md) for scope, evidence and newer results. Earlier scaffold TDD history is incomplete; no unrecorded failing runs are claimed.

## My AI Usage

**Lovable:** Initial interface, design tokens, data model, API contract and domain tests.

**ChatGPT:** React/Express/MongoDB adaptation, booking and authorization logic, checkout, UI features, debugging, deployment, test suites and documentation.

AI accelerated scaffolding and iteration, but generated code needed validation. For example, browser-local bookings were replaced with persistent MongoDB transactions, and real automated tests were run rather than relying on generated test claims. The project owner should review the code and explain these choices independently. AI-assisted commit trailers are retained. Earlier trailers were rewritten to an unassociated placeholder email to avoid wrongly attributing AI assistance to an unrelated GitHub account; the original bundle was retained. New commits use the assessment's specified trailer.

Original conversation records are in [prompts/](prompts/). Lovable history is preserved; complete ChatGPT exports or share links remain required before submission. See the [detailed guide](docs/setup-and-api.md) and [media credits and history](docs/development-notes.md).
