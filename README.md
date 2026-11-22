# TRAVELI web

TRAVELI is a Persian-first travel and commerce application built with Next.js App Router, React, strict TypeScript, Prisma and PostgreSQL. It includes storefronts, a gallery, editorial content, partner workflows and governed provider rankings. Release status and approval boundaries are recorded in [implementation progress](docs/implementation/progress.md).

## Repository and review flow

Canonical repository: https://github.com/sepehraryamanict-dot/traveliwebsite. The default branch is `main`.

The existing release work is stacked: [PR #1](https://github.com/sepehraryamanict-dot/traveliwebsite/pull/1) targets main; [PR #2](https://github.com/sepehraryamanict-dot/traveliwebsite/pull/2) targets PR #1's branch. The November local synchronization builds on PR #2. Review in dependency order; opening a PR does not approve merging, production deployment, real payments or activation of commercial ranking policies.

Use a named feature branch, focused commits and a PR with verification evidence. Preserve both histories; never force-push shared release branches. See the [synchronization report](docs/implementation/github-sync-2026-11-21.md).

## Requirements

- Node.js 24 and npm (install dependencies with `npm ci` using the committed lockfile).
- PostgreSQL for persistent development; Docker Compose is an optional local database provider.
- Chromium for browser tests: `npx playwright install chromium` (Linux CI also needs browser system dependencies).

## New development environment

1. Run `npm ci`.
2. Copy `.env.example` to `.env`; replace the AUTH_SECRET and local seed password placeholders. Never reuse development credentials in production.
3. Start the database with `docker compose up -d --wait`, or set DATABASE_URL for a separate development PostgreSQL instance.
4. Run `npm run db:generate` and `npm run db:migrate`.
5. For a new development database only, set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (at least 12 characters), then run `npm run db:seed`.
6. Run `npm run dev` and open http://localhost:3000/fa.

For a disposable native demo, see [local and release operations](docs/runbooks/local-and-release.md) before running `npm run dev:local`. Never seed, reset or migrate an existing owner database as part of repository synchronization.

### Established owner preview

The established preview is http://127.0.0.1:3000/fa. Its active checkout is the `traveli website` worktree identified in [AGENTS.md](AGENTS.md), not necessarily the main checkout directory. Follow [the owner preview runbook](docs/runbooks/start-local.fa.md), reuse its database and port, and do not replace it with a newly seeded demo. Machine-specific launch helpers and credentials remain in ignored `.local/` files.

## Verification

`npm run verify:clean` installs and verifies a fresh source snapshot. Individual gates:

- `npm run db:generate`
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run test:integration`
- `npm run test:restore`
- `npm run test:e2e`
- `npm run build`

Database tests create isolated UTF-8 PostgreSQL instances and clean them up afterward. They must not use the owner database. Production builds need build-scoped AUTH_SECRET, DATABASE_URL and APP_URL settings; use dummy build credentials, never production secrets. CI runs these gates in [.github/workflows/ci.yml](.github/workflows/ci.yml).

Health endpoints: `/api/health` and `/api/ready`. Production rejects local payment mode and requires HTTPS. Production launch and commercial-policy activation require separate owner approval.

## Source and private files

- `src/`: application routes, components and domain modules.
- `prisma/`: schema, versioned migrations and development seeds.
- `tests/`: integration, browser and restore coverage.
- `public/`: runtime assets; `docs/design-assets/`: intentional design sources and approval references.
- `docs/`: build brief, decisions, acceptance evidence and runbooks. Original supplied documents remain unchanged.

Do not commit environment files, database copies, credentials, local recovery bundles, dependency directories, build output or test reports. Only `.env.example` belongs in Git. Local backups are private recovery material and must not be pushed.

Browser fixture routing: `npm run test:e2e` and explicit `.spec.ts` selections automatically split ordinary tests from partner, ranking and protected-commerce suites. Those suites use their existing dedicated runners, preparing test-only Eli identities/policies before their isolated Next server starts. Caller-owned `--config` and non-file filters retain their explicit configuration behavior. No owner account or real commercial policy is activated.
