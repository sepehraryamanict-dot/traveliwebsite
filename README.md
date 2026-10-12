# TRAVELI web

Release 1 Modular Monolith. Native Node.js execution, Next.js App Router, strict TypeScript and Tailwind. The Build Brief is authoritative; see `docs/implementation/progress.md` for verified progress and rulings.

## Local setup

Requires Node.js 24. Native demo without Docker: `npm ci`, `npm run db:generate`, `npm run dev:local`. See [local and release runbook](docs/runbooks/local-and-release.md) for test credentials and release requirements. Persistent local setup:

1. `npm ci`
2. Copy `.env.example` to `.env` and generate a random `AUTH_SECRET` of at least 32 characters.
3. `docker compose up -d --wait`
4. `npm run db:generate` and `npm run db:migrate`
5. Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (12+ characters), then run `npm run db:seed`.
6. `npm run dev`

Do not use the example database password outside local development. Production refuses local payments and requires HTTPS. Seeds are disabled in production and never print admin passwords.

## Verification

Run `npm run verify:clean` for all gates in a fresh source snapshot with a clean lockfile install. Individual gates: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`, `npm run test:e2e`, `npm run build`. Integration/browser tests start isolated UTF-8 PostgreSQL on an available loopback port, apply real migrations/seeds and stop afterward. Docker is not required. Health: `/api/health`; readiness: `/api/ready`. Production build requires AUTH_SECRET; use build-scoped configuration, never live secrets in artifacts. External launch inputs are listed in the runbook.

## Source locations

The supplied v1.4 DOCX files and saved plan are directly under `docs/`, instead of the historical paths in the start prompt. Original documents remain unchanged.
