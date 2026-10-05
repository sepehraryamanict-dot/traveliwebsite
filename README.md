# TRAVELI web

Release 1 Modular Monolith. Native Node.js execution, Next.js App Router, strict TypeScript and Tailwind. The Build Brief is authoritative; see `docs/implementation/progress.md` for verified progress and rulings.

## Local setup

Requires Node.js 22+ and Docker with Compose for PostgreSQL.

1. `npm ci`
2. Copy `.env.example` to `.env` and generate a random `AUTH_SECRET` of at least 32 characters.
3. `docker compose up -d --wait`
4. `npm run db:generate` and `npm run db:migrate`
5. Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (12+ characters), then run `npm run db:seed`.
6. `npm run dev`

Do not use the example database password outside local development. Production refuses local payments and requires HTTPS. Seeds are disabled in production and never print admin passwords.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration` and `npm run build`. Integration tests start an isolated UTF-8 PostgreSQL cluster on loopback port 54329, apply real migrations and stop it afterward; Docker is not required for these tests. Test files live under ignored `.local/test-db/`. Health: `GET /api/health` returns `{ "status": "ok" }` independently of database readiness. End-to-end coverage is added by subsequent plan tasks.

## Source locations

The supplied v1.4 DOCX files and saved plan are directly under `docs/`, instead of the historical paths in the start prompt. Original documents remain unchanged.
