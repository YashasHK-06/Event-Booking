# Historical development notes

This is the earlier README, preserved for attribution and development history. Some intermediate descriptions no longer match current behavior; the root README is the authoritative setup guide.

# AfterHours

Location-aware event discovery and booking application. React / Vite / Tailwind, Express, MongoDB Atlas, JWT, Three.js.

## Run locally
1. Node 22, npm, and MongoDB Atlas (replica set / transaction support).
2. Copy .env.example to .env. Set MONGODB_URI and JWT_SECRET (at least 32 random characters). Set ADMIN_EMAIL / ADMIN_PASSWORD to bootstrap a fresh admin account. Never commit credentials.
3. Optionally set SEED_DEMO=true to seed clearly labelled demonstrations. Set TICKETMASTER_API_KEY for authorized external discovery, subject to provider coverage.
4. npm install; npm run dev. Frontend runs on Vite; Express listens on port 3001.
5. npm test; npm run build.

## Deployment
GitHub main is linked to Vercel. Set environment variables on the Vercel project and redeploy. Use a dedicated database user and database. External listings remain discovery-only; no third-party tickets are sold. Payment is simulated and never collects real card, bank or UPI details.

## Booking model
All mandatory REST endpoints remain. Stadium section seat identifiers are illustrative and are not official venue seat maps. Booking and cancellation update inventory and booking documents within MongoDB transactions. Quantity-only bookings remain supported; selected seat IDs are optional. Sign in as a customer, create a checkout using POST /api/events/:id/checkout with tickets and optional seatIds, then POST /api/events/:id/book with tickets, optional seatIds, checkoutId and paymentAction: simulate-success. Checkout ownership, expiry, event, quantity, seats and price are validated server-side. A MongoDB transaction consumes the checkout and creates the booking; no ticket is issued on failure. A booking snapshots its ticket price. Owner registration is restricted to the configured email and setup-code digest. User roles are verified server-side.

## Media
City photographs from Wikimedia Commons: Vidhana Soudha (Rameshng, CC BY-SA 3.0), Taj Mahal Palace Hotel facade (DesiBoy101, CC BY 4.0), Mysore Palace illuminated (Sadafaasiyapandya, CC BY-SA 3.0). Attribution and file links appear in the city intro. Images are cropped for display. City introduction currently animates a still photo for five seconds; actual licensed video footage is not yet supplied. Demo event photos use Unsplash image URLs from the initial scaffold; per-image rights review remains pending.

## My AI Usage
Lovable generated the initial design tokens, SQL schema, REST contract, domain tests and API scaffolding. ChatGPT recovered and adapted that source, implemented the React/Express application, and migrated the active API to MongoDB. Original Lovable revision 17319f887358da0d71e6c6c923254a53150debef is preserved in part under reference/lovable; its original Git history was not exported. No fabricated TDD history is intended. Original prompt histories must be exported before assessment submission. Test claims require actual execution; MongoDB integration and browser verification remain pending.

## Catalogue sources and verification
Nine factual public listings checked on 11 December 2026 are stored with original source URLs in src/lib/curated.ts. They are dated listings, not live inventory. External prices remain unknown unless supplied by a configured provider; no external ticket purchase occurs on Eventora. The Ticketmaster Discovery adapter requires an API key. No permission to reproduce official posters or to sell BookMyShow/District inventory has been obtained.

## Seat plan tests
On 11 December 2026, the four seat-plan tests were executed locally against copies of the red stub and green implementation: 4 failures against the stub, 4 passes against the implementation. These were retrospective checks of the committed revisions; the red commit's earlier assertion of execution before commit was premature. The tests cover ID stability, exact selection, unavailable and duplicate seats, and automatic assignment. Database concurrency and browser end-to-end tests remain pending.

## Extended city portraits
All 12 existing city options now have landmark images and individual cultural copy. The nine added photographs use the following Commons file pages and license choices. The five-second effect animates the still image; real video assets are not bundled. External image loading is not yet browser-verified.

- Delhi: [India Gate](https://commons.wikimedia.org/wiki/File:India_Gate.jpg) — MichaelJanich, CC BY-SA 3.0.
- Chennai: [Kapaleeshwarar Temple](https://commons.wikimedia.org/wiki/File:The_Kapaleeshwarar_Temple_in_Chennai.jpg) — Dassap, CC BY-SA 4.0.
- Hyderabad: [Charminar](https://commons.wikimedia.org/wiki/File:Charminar%2C_Hyderabad%2C_Telangana%2C_India.jpg) — Craftofolio.media, CC BY-SA 4.0.
- Pune: [Shaniwar Wada](https://commons.wikimedia.org/wiki/File:Shaniwar_Wada_Main_Gate_01.jpg) — Wikimedia Commons (see file page), CC0 1.0.
- Kolkata: [Victoria Memorial](https://commons.wikimedia.org/wiki/File:Victoria_Memorial%2C_Monument%2C_Kolkata%2C_India.jpg) — Vyacheslav Argenberg, CC BY 4.0.
- Ahmedabad: [Sidi Saiyyed Mosque](https://commons.wikimedia.org/wiki/File:Sidi_Saiyyed_Mosque%2C_Ahmedabad.jpg) — Bernard Gagnon, CC BY-SA 3.0.
- Goa: [Basilica of Bom Jesus](https://commons.wikimedia.org/wiki/File:Basilica_of_Bom_Jesus%2C_Goa.JPG) — Kaustav.piku, CC BY-SA 3.0.
- Mangaluru: [Kudroli Gokarnanatha Temple](https://commons.wikimedia.org/wiki/File:Kudroli_Gokarnanatha.jpg) — MilindRuparel89, CC BY-SA 4.0.
- Kochi: [Fort Kochi fishing nets](https://commons.wikimedia.org/wiki/File:Chinese_fishing_nets_at_Fort_Kochi.jpg) — Vis M, CC BY-SA 4.0.


## Interface update
AfterHours uses a light default theme, optional saved dark theme, permission-based browser location, a non-cropped city hero, promotional CSS tickets, and a focused stand seat picker. External event inventory is not sold by this application. Existing MongoDB database and API contracts remain unchanged. City images remain remote Commons assets; actual browser loading performance has not yet been measured.


The 12 city thumbnails are now bundled locally (250–500px source copies) with a progressive remote high-resolution enhancement. The full image is retained using contain sizing. Source metadata is in CityIntro.tsx. Published BCCI fixtures and two Novarace running listings were added on 11 December 2026; actual ticket sale status is not confirmed and dates can change. External provider credentials are still needed for broad live ingestion. No claim of an exhaustive live catalogue is made.


## Dark interface and booking simulation
The site is dark-only. The city hero fills the viewport with a blurred cover backdrop and an uncropped foreground image, animated for 2.5 seconds. This is a photograph-based motion effect, not live footage. Media credits are in the footer. The browser-local simulation stores sample reservations in localStorage, assigns seat IDs, decrements available inventory, and restores seats on cancellation. Imported real-event listings use explicitly simulated prices and capacities; they are not official sales or verified availability. The MongoDB-backed path remains separate and requires configuration. Browser-local storage is not a substitute for persistent database requirements in the assessment.


## Stadium exploration and seat holds
Stand selection keeps the stadium visible; Continue opens the seat matrix. Five-minute holds are excluded from other customers' selectable inventory. MongoDB event documents store expiring holds, updated and checked in transactions. Simulation uses browser localStorage with best-effort cross-tab synchronization, not cross-device inventory. Shared MongoDB holds require configuration and integration testing. All cities use the same licensed Taj Mahal panorama (Salilgk, CC BY-SA 4.0), with local low-resolution image and progressive enhancement. Motion is a 2.5-second CSS camera effect, not recorded video.


## Dynamic event artwork and quote library
The city hero uses the Taj Mahal only for All cities and the previous unique landmarks for specific cities. Runtime Wikimedia Commons searches use event title, city, teams and genre, check reusable license metadata, and display representative photo attribution; provider/admin images take precedence. Event-image binaries are not persisted or committed. Only a bounded in-memory lookup cache is used per page session. Search is best effort; no official event poster or future-match photo is guaranteed. The detail hero displays a single event title with a randomized genre quote. The checked-in library contains 2400 original two-sentence editorial variations assembled from authored genre lines and endings, plus 7 sourced attributed quotations. Original lines are explicitly labelled, not attributed to famous people. No claim of thousands of verified celebrity quotes is made.


## Theme, featured events and seat orientation
Dark is the default; the header offers a saved light theme. Photo edges use CSS gradients against the theme background. Top picks use the existing upcoming available catalogue, prioritizing cricket and then genre diversity, with Bengaluru and Mumbai groups under All cities. Fewer than three are shown if a city lacks sufficient eligible listings. No popularity or live external availability is inferred. The seating UI maps existing seat identifiers to ten-seat schematic rows, with Row A nearest the pitch and lower/middle/upper levels determined from the stand's row count. Seat IDs, booking and hold APIs are unchanged. New unit tests cover row mapping, tiers and pick selection; browser and database integration verification is separate.


## Interactive stand seating
Every stand uses a CSS-rendered chair view with stepped aisles, row labels, zoom controls and a seat detail panel showing the current ticket price. Selecting a chair inspects it; Add to cart uses the existing hold API. Booked and held chairs can be inspected but not added. Stand switching preserves selected seats. The visual is schematic (not an official stadium map), and the existing ten-seat row mapping and persistent IDs are unchanged. Simulation and database inventory remain separate.


## Local artwork and tier capacity
32 licensed representative photographs are bundled under public/events (approx. 919 KB total); two images per pool are selected randomly per event on a fresh page load and remain stable during rendering. The title/category selects IPL, Ranji, Test, ODI, T20, Sunburn, Foo Fighters and other pools. Unsupported categories show a lightweight category icon rather than unrelated imagery. Admin-uploaded local images take priority. City heroes use their existing local thumbnails only. Required media credits are on /legal.html, not in the footer or posters. No external image search runs at display time. Lower cricket tiers retain approximately 1/2.2 of seats, middle tiers approximately 1/1.5 and upper tiers stay unchanged; rounding is per stand/tier and active holds and bookings are preserved. Removed seats are excluded from simulation and MongoDB booking/hold allocation; no stored seat identifiers are renumbered. MongoDB integration has not been tested with a live database.


## Cricket artwork and catalogue return
ODI has five local representative photographs, Test and T20 have three each, and the other pools retain two. Selection is uniform on fresh page loads and stable per event while navigating. Additional licenses are on /legal.html. Opening an event saves the source page, all filters, scroll offset and source card in browser history and session storage. Back to results returns to the source catalogue, including after sign-in/reload where a saved snapshot exists; direct links without a source open Explore. Browser back restores the catalogue snapshot. No database or seat allocation changes were made. New unit tests cover snapshot normalization and artwork range selection.


## City photo clarity and sample catalogue
The production build attempts to fetch 1280px Wikimedia Commons city photographs into dist/cities as local JPEGs; if fetching fails the bundled thumbnail remains usable. The hero uses responsive srcset and no runtime third-party city photo request. Attribution remains in /legal.html. The catalogue has 15 additional explicitly fictional sample listings per city (180 new in 12 cities), using existing real representative photo pools and fixed dates. Samples are visible in database-free mode; they are not official events. No AI-generated event art has been added. The location default is Mumbai, permission is requested once per session, and denied or unavailable location falls back to Mumbai. Supported metro areas are approximated using distance radii, not municipal boundaries. Unsupported coordinates show a three-second red alert before selecting All cities; a manual selection cancels pending detection. Existing in-session catalogue navigation is retained.


## Expanded photograph pools
The build downloads a curated list of 42 additional licensed historical photographs to local assets, creates a manifest containing only successful downloads, and generates attribution in /event-photo-credits.html. No remote searches or images are fetched by the browser for these pools. Existing bundled images remain available if a download fails. A shuffled bag chooses each photo once before reusing it within its pool; the event keeps its photo throughout a page session, including booking navigation. Reloading reshuffles. Local development without running the photo script uses the original bundled assets. The pictures are representative, not official upcoming-event posters or endorsements.

## Recruiter walkthrough and mock checkout (current implementation)

- Open https://event-booking-alpha-sepia.vercel.app/#admin and choose Explore as Demo Admin. No owner password or registration is required. Demo access expires after one hour. The shared sandbox uses demo-prefixed MongoDB collections in the same database; it cannot read or modify production events, users or bookings. Reviewers can create, edit, delete and add seats to demo events and manage demo venues. Demo media upload and customer checkout are disabled. Set DEMO_ADMIN_ENABLED=false and redeploy to disable new demo sessions.
- Register a customer account using a unique email and password. Select a database-backed sample event, choose tickets, proceed to payment, select a mock method and simulate success. Failed or abandoned checkout does not issue a ticket or decrement inventory. Payment is simulated; no real financial information is requested.
- My Tickets requires sign-in. Confirmed simulated-paid reservations are downloadable as PDFs without browser print headers. Sign out and sign in with the same account to retrieve the persistent bookings. Legacy unpaid reservations remain visible to their owner for cancellation but cannot be downloaded. Old browser-only demo reservations are not imported.
- Owner setup requires ADMIN_SETUP_EMAIL and ADMIN_SETUP_CODE_SHA256; use a private random setup code, keep its digest in the environment, never publish the code. Do not share the owner's login with reviewers.
- The updated checkout contract adds a prerequisite to the assessment booking endpoint. The original route and tickets field remain; automated API reviewers must create a checkout first. The new policy tests were committed before implementation; passing results require execution and are not asserted here.

## Transparent checkout charges
The mock checkout charges 1% of the ticket subtotal, rounded to the nearest paise and capped at INR 15 per order. Illustrative tax is 18% of the platform fee, rounded to the nearest paise. This is a demonstration pricing policy, not a statement of applicable Indian GST or a real tax invoice. Free tickets incur no fees. The original assessment totalMinor remains the ticket subtotal (unit price multiplied by ticket quantity); payableMinor includes the fee and illustrative tax. These amounts are calculated server-side, validated against the checkout, and stored with the reservation so previous tickets retain their original pricing. No real money is collected.
