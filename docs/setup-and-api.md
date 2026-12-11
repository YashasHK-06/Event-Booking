# AfterHours — Event Ticket Booking System

AfterHours is a full-stack event discovery and ticket reservation application built for the Incubyte Event Ticket Booking TDD Kata. Customers discover upcoming events, reserve tickets and manage bookings. Administrators manage the event catalogue, venues and seat inventory.

[Live application](https://event-booking-alpha-sepia.vercel.app/) · [Recruiter admin portal](https://event-booking-alpha-sepia.vercel.app/#admin) · [Test report](test-report.md) · [CI results](https://github.com/YashasHK-06/Event-Booking/actions)

## Reviewer walkthrough

1. Open the live application, choose a city and explore an upcoming database-backed sample event.
2. Register a customer account and sign in.
3. Select ticket quantity or stadium seats, proceed to payment, review the charges and complete the simulated payment.
4. Open My Tickets, download the PDF ticket, sign out and sign back in. Your bookings are retained in MongoDB. Cancel an eligible booking to restore its inventory.
5. For administrative features, sign out and open the [Admin Portal](https://event-booking-alpha-sepia.vercel.app/#admin). Select **Explore as Demo Admin → Enter demo dashboard**. No private owner credentials are required. The shared demo sandbox has separate MongoDB collections, a one-hour token and no access to customer bookings or production inventory.

All payments are simulated. No real payment or real admission ticket is provided. Upcoming public listings are materialized as database-backed mock inventory with simulated prices and capacity; they are not authorized ticket inventory.

## Architecture

- **Frontend:** React, TypeScript, Vite, CSS, Tailwind, React Three Fiber / Three.js.
- **Backend:** Node.js 22, Express, TypeScript, Zod validation.
- **Database:** MongoDB Atlas with persistent events, users, bookings, venues and checkout records; replica-set transactions protect inventory.
- **Authentication:** bcrypt password hashes, signed JWTs, role checks, owner-only cancellation.
- **Deployment:** Vercel, with GitHub Actions tests against an isolated MongoDB replica set.

```text
src/                  React views, event catalogue and seat explorer
src/lib/api/          Shared API schemas and contracts
src/lib/domain/       Pricing, seat allocation, holds and booking rules
src/test/             Domain and API contract tests
server/               Express routes, MongoDB initialization and integration tests
api/                  Vercel serverless entry point
public/               Local media assets and attribution
docs/                 Screenshots, test report and historical notes
prompts/              Original AI conversation records
.github/workflows/    Automated verification
```

## Local setup

Prerequisites: Git, Node.js 22, npm and MongoDB Atlas (or a local MongoDB replica set). A standalone MongoDB instance is not sufficient for multi-document transactions.

```bash
git clone https://github.com/YashasHK-06/Event-Booking.git
cd Event-Booking
npm install
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Configure your private `.env` file:

| Variable | Purpose |
| --- | --- |
| MONGODB_URI | Connection string to your own MongoDB replica set |
| MONGODB_DB | Dedicated database name, e.g. afterhours |
| JWT_SECRET | Random secret of at least 32 characters |
| ADMIN_EMAIL / ADMIN_PASSWORD | Bootstrap a local administrator; use a unique password of at least 12 characters |
| SEED_DEMO | true to seed sample events |
| DEMO_ADMIN_ENABLED | true to allow isolated recruiter admin sessions |
| ASSESSMENT_DIRECT_BOOKING | false normally; true for local quantity-only kata API evaluation |
| ADMIN_SETUP_EMAIL / ADMIN_SETUP_CODE_SHA256 | Optional owner-only admin registration configuration |
| TICKETMASTER_API_KEY | Optional external discovery provider; not needed for the assessment |
| PORT | Express port, default 3001 |

Generate a local JWT secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Never commit actual credentials.

```bash
npm run dev
```

This starts the Vite frontend (normally http://localhost:5173) and Express API (http://localhost:3001); Vite proxies API requests. Sign in with your configured local administrator account or use the demo admin portal. The frontend always uses mock checkout regardless of the local API assessment flag.

```bash
npm test
npm run build
```

For the full database integration suite, set `TEST_MONGODB_URI` to a disposable replica set before running `npm test`. Do not point it at production. CI automatically provisions this database. See [test report](test-report.md).

## Required REST API

Protected requests require `Authorization: Bearer <accessToken>`, returned by registration or login. Prices are in integer paise. Administrative endpoints require the administrator role.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | /api/auth/register | Register customer |
| POST | /api/auth/login | Authenticate |
| POST | /api/events | Add event (admin) |
| GET | /api/events | Upcoming published events |
| GET | /api/events/search | Filter by q, city, venue, category, from, to, minPrice, maxPrice |
| PUT | /api/events/:id | Update event (admin) |
| DELETE | /api/events/:id | Delete event (admin; events with booking history must be unpublished instead) |
| POST | /api/events/:id/book | Book tickets |
| POST | /api/events/:id/add-seats | Add seats (admin) |
| GET | /api/bookings/me | Own booking history |
| POST | /api/bookings/:id/cancel | Cancel own booking before event starts |

Use the local administrator to create a venue (POST /api/venues with name, city, capacity and isStadium) before creating an event. Example event body:

```json
{"code":"REVIEW-001","title":"Music showcase","description":"Sample event","category":"Music","city":"Bengaluru","venueId":null,"startsAt":"2027-01-10T12:00:00.000Z","priceMinor":49900,"totalSeats":100,"imageUrl":null,"status":"published"}
```

Use a future date when testing. A real venue UUID from the venue endpoint is recommended; the event schema accepts null for API-created events.

### Assessment compatibility and payment policy

For the original kata contract, set `ASSESSMENT_DIRECT_BOOKING=true` **only in a local non-production environment**. Then POST /api/events/:id/book with `{"tickets":2}`. The booking is saved and inventory decreases atomically. This mode never issues a simulated-paid PDF ticket and is disabled on Vercel and in production.

In normal use, POST /api/events/:id/checkout with tickets and optional seatIds, then POST /api/events/:id/book with the same tickets and seatIds, checkoutId and paymentAction: "simulate-success". The authenticated checkout is valid for five minutes; the server checks ownership, price, event and seat selection. A single transaction consumes it and records the booking. Retrying a paid checkout returns its existing booking. A failed or abandoned payment does not reserve inventory.

Ticket subtotal is preserved in totalMinor as required by the kata; the separate payableMinor field includes a 1% platform fee capped at INR 15 per order and illustrative tax of 18% of the fee. No real tax is collected. Free events incur no charge.

### Business rules

Unique normalized event codes are enforced by MongoDB indexes. Ticket counts must be positive whole numbers within available inventory. Past events cannot be booked. A booking snapshots the unit price and ticket subtotal, user, event, time and status. Booking/cancellation transactions prevent conflicting inventory changes, and only the booking owner can cancel before the event begins. A cancelled booking cannot be cancelled again.

## Screenshots

Actual captures from the live application, December 11, 2026.

**Event discovery and filters**

![Desktop event catalogue](screenshots/catalogue.jpg)

**Administrator access**

![Recruiter admin entry](screenshots/admin-portal.jpg)

**Mobile catalogue**

![Mobile event catalogue](screenshots/mobile-catalogue.jpg)

## Tests and development workflow

The observed [CI run 48790027465](https://github.com/YashasHK-06/Event-Booking/actions/runs/48790027465) passed 79 tests (69 unit/domain and 10 MongoDB REST integration), with zero failures; frontend compilation also passed. The subsequent [CI run 48791249277](https://github.com/YashasHK-06/Event-Booking/actions/runs/48791249277) repeated all 79 tests, compiled the frontend and passed the Chromium end-to-end walkthrough for registration, payment failure/success, PDF downloads, sign-out/sign-in persistence, cancellation, recruiter admin and mobile catalogue. [Six browser screenshots](https://github.com/YashasHK-06/Event-Booking/actions/runs/48791249277/artifacts/16526555303) were captured in that run using a disposable test database. See [the detailed report](test-report.md) for evidence and limitations.

The repository contains tests-first commits for individual features, followed by implementations and refinements. Earlier scaffold history is incomplete: no claim is made that every original feature has a recorded failing run before its implementation. The integration suite exercises the required API and business rules against a disposable replica set.

## My AI Usage

**Tools used:** Lovable and ChatGPT.

Lovable created the initial Eventora scaffold, design tokens, React interface, database schema, REST contract and domain tests. Its original revision was recovered in part; original Lovable Git history was not exported.

ChatGPT helped adapt that scaffold into the AfterHours React/Express/MongoDB application, develop the interactive stadium UI, design the location-aware catalogue, write booking and checkout policies, implement authentication and role checks, configure Atlas/Vercel, debug deployment issues, and add test cases, CI and documentation. AI-assisted commits retain the prescribed co-author trailers.

**Workflow reflection:** AI accelerated scaffolding, iteration and debugging, but generated code and claimed test results needed independent verification. For example, the original local-only reservation simulation did not satisfy the persistence requirement; the design was corrected to MongoDB-backed bookings, and checkout enforcement was separated from the explicit local kata API evaluation mode. The automated tests were executed in CI instead of treating generated tests as evidence of correctness. The project owner must review the implementation, understand these choices and provide their own interview reflection rather than claiming unperformed manual work.

Original conversation records: [prompts/](../prompts/). The complete Lovable main-thread response has been preserved. All original ChatGPT sessions must still be exported or linked before submission; no summaries substitute for those histories. Credentials and personal information must be redacted before publication.

## Media and limitations

Representative photographs and their credits are documented on the site's /legal.html and /event-photo-credits.html pages and in [historical development notes](development-notes.md). Stadium views are schematic, not official venue seating plans. External listings use explicitly simulated inventory and historical photographs do not imply verified current inventory or authorization to sell tickets. Demo data and payment are clearly labelled.

The live application was deployed on Vercel and database connectivity verified. The customer checkout and reviewer-admin journeys passed the automated Chromium walkthrough against a disposable database; the production site's database health was verified separately. Cross-browser compatibility and a full production transaction walkthrough are not claimed. The shared reviewer sandbox is a demonstration, not a multi-tenant production environment. Production hardening would include stronger rate limits and isolated per-reviewer workspaces.
