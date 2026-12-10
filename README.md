# Eventora

Location-aware event discovery and booking application. React / Vite / Tailwind, Express, MongoDB Atlas, JWT, Three.js.

## Run locally
1. Node 22, npm, and MongoDB Atlas (replica set / transaction support).
2. Copy .env.example to .env. Set MONGODB_URI and JWT_SECRET (at least 32 random characters). Set ADMIN_EMAIL / ADMIN_PASSWORD to bootstrap a fresh admin account. Never commit credentials.
3. Optionally set SEED_DEMO=true to seed clearly labelled demonstrations. Set TICKETMASTER_API_KEY for authorized external discovery, subject to provider coverage.
4. npm install; npm run dev. Frontend runs on Vite; Express listens on port 3001.
5. npm test; npm run build.

## Deployment
GitHub main is linked to Vercel. Set environment variables on the Vercel project and redeploy. Use a dedicated database user and database. External discovery redirects to official provider pages and does not sell third-party tickets. No payment processing.

## Booking model
All mandatory REST endpoints remain. Stadium section seat identifiers are illustrative and are not official venue seat maps. Booking and cancellation update inventory and booking documents within MongoDB transactions. Quantity-only bookings remain supported; selected seat IDs are optional. A booking snapshots its ticket price. Admin accounts cannot self-register. User roles are read server-side.

## Media
City photographs from Wikimedia Commons: Vidhana Soudha (Rameshng, CC BY-SA 3.0), Taj Mahal Palace Hotel facade (DesiBoy101, CC BY 4.0), Mysore Palace illuminated (Sadafaasiyapandya, CC BY-SA 3.0). Attribution and file links appear in the city intro. Images are cropped for display. City introduction currently animates a still photo for five seconds; actual licensed video footage is not yet supplied. Demo event photos use Unsplash image URLs from the initial scaffold; per-image rights review remains pending.

## My AI Usage
Lovable generated the initial design tokens, SQL schema, REST contract, domain tests and API scaffolding. ChatGPT recovered and adapted that source, implemented the React/Express application, and migrated the active API to MongoDB. Original Lovable revision 17319f887358da0d71e6c6c923254a53150debef is preserved in part under reference/lovable; its original Git history was not exported. No fabricated TDD history is intended. Original prompt histories must be exported before assessment submission. Test claims require actual execution; MongoDB integration and browser verification remain pending.
