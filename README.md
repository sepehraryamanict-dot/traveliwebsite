# TRAVELI web

Release 1 Modular Monolith. Native Node.js execution, Next.js App Router, strict TypeScript and Tailwind. The Build Brief is authoritative; see `docs/implementation/progress.md` for verified progress and rulings.

## Local setup

Requires Node.js 22+ and Docker with Compose for PostgreSQL.

1. `npm ci`
2. Copy `.env.example` to `.env` and generate a random `AUTH_SECRET` of at least 32 characters.
3. `docker compose up -d --wait`
4. `npm run dev`

Database migration and seed commands will be introduced by Task 2. Do not use the example database password outside local development. Production refuses local payments and requires HTTPS.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Health: `GET /api/health` returns `{ "status": "ok" }` independently of database readiness. End-to-end and database integration coverage are added by subsequent plan tasks.

## Source locations

The supplied v1.4 DOCX files and saved plan are directly under `docs/`, instead of the historical paths in the start prompt. Original documents remain unchanged.
