# TRAVELI First User Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Deliver a production-shaped TRAVELI web vertical slice from landing page through registration, tiered gallery access, local upgrade and CMS publication.

**Architecture:** Build a Next.js Modular Monolith with bounded modules and server-side authorization. PostgreSQL/Prisma is authoritative for transactional and content state; external systems sit behind provider ports, with deterministic local adapters enabling immediate development.

**Tech Stack:** Next.js 15+, React, TypeScript strict mode, Tailwind CSS, PostgreSQL, Prisma, Vitest, Playwright, Docker.

**Spec:** `docs/TRAVELI CODEX BUILD BRIEF v1.0.md`

## Global Constraints

- Persian is live at `/fa`; `/en/coming-soon` is the English destination for Release 1.
- Public, Exclusive and VIP tiers exist from the first vertical slice.
- Protected data and media access are authorized on the server.
- Content uses Draft, Internal Review, Approved, Published and Archived lifecycle states.
- Money uses integer minor units plus ISO currency; the development default is IRR.
- Node.js is the default runtime; public indexable routes use SSG or SSR.
- Provider SDKs never enter domain modules.
- Core journeys must work without external credentials and without AI.
- Each task ends with passing lint, typecheck and its focused tests.

## Review Focus

- A forged client tier must not expose protected content; exercise direct API and media access in Task 5.
- A replayed payment callback must not duplicate subscription or entitlement state; exercise it in Task 6.
- A stale CMS revision must not overwrite newer content; exercise it in Task 4.
- Persian and English routes must not create duplicate indexable pages; exercise canonical/robots behavior in Task 3.
- Account deletion must not corrupt financial/audit records; exercise pseudonymization and retention behavior in Task 8.

---

### Task 1: Repository and executable foundation

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`
- Create: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/api/health/route.ts`
- Create: `docker-compose.yml`, `.env.example`, `README.md`
- Test: `src/app/api/health/route.test.ts`

**Interfaces:**
- Produces: validated environment configuration and `GET /api/health` returning `{ status: "ok" }`.

- [x] Initialize Next.js 15+ with TypeScript strict mode, Tailwind and App Router.
- [x] Write a failing health-route test and environment-validation test.
- [x] Implement the health route and typed environment loader; run focused tests until passing.
- [x] Add PostgreSQL Docker service and documented install, migrate, seed, test and dev commands.
- [x] Run lint, typecheck, unit tests and production build; commit `chore: initialize traveli application`.

### Task 2: Database, identity and authorization foundation

**Files:**
- Create: `prisma/schema.prisma`, `prisma/seed.ts`
- Create: `src/modules/identity/*`, `src/modules/audit/*`
- Create: `src/lib/auth/*`, `src/lib/db.ts`
- Test: `src/modules/identity/*.test.ts`, `tests/integration/auth.test.ts`

**Interfaces:**
- Produces: `requireUser()`, `requireRole(role)`, append-only `recordAuditEvent(input)` and seeded admin workflow.

- [x] Write failing tests for registration, login, session expiry, role denial and audit recording.
- [x] Define User, Account/Session, RoleAssignment and AuditEvent models with required constraints.
- [x] Implement authentication and server-side role checks without exposing secrets to client components.
- [x] Apply migration and seed; pass identity integration tests.
- [x] Run lint, typecheck and build; commit `feat: add identity and authorization foundation`.

### Task 3: Locale shell and technical SEO

**Files:**
- Create: `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx`
- Create: `src/app/en/coming-soon/page.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`
- Create: `src/modules/seo/route-policy.ts`, `src/components/navigation/*`
- Test: `src/modules/seo/route-policy.test.ts`, `tests/e2e/locales.spec.ts`

**Interfaces:**
- Produces: route policy containing rendering, canonical, indexation, cache and schema classification.

- [x] Write failing tests for `/fa`, canonical metadata, RTL layout and non-indexable `/en/coming-soon`.
- [x] Implement the Persian responsive shell and English-labelled navigation buttons.
- [x] Implement sitemap, robots and route-policy metadata.
- [x] Pass route tests and verify no duplicate indexable locale URL.
- [x] Commit `feat: add locale shell and seo policy`.

### Task 4: Internal CMS vertical slice

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `src/modules/content/domain/*`, `src/modules/content/application/*`, `src/modules/content/infrastructure/*`
- Create: `src/app/fa/admin/content/*`, `src/app/api/admin/content/*`
- Test: `src/modules/content/**/*.test.ts`, `tests/e2e/admin-content.spec.ts`

**Interfaces:**
- Produces: `ContentRepository`, `MediaRepository`, `ContentManagementService`, `PreviewTokenService` and published-content query.

- [x] Write failing lifecycle, authorization, preview-token, audit-event and stale-revision tests.
- [x] Add Content, ContentRevision, MediaAsset and workflow/audit persistence models and migration.
- [x] Implement repository ports, local adapters and workflow service.
- [x] Build Admin Content Editor, Workflow Status, Media Picker and Preview Link.
- [x] Pass service, API and end-to-end publication tests; commit `feat: add internal cms workflow`.

### Task 5: Membership and protected galleries

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `src/modules/membership/*`, `src/modules/gallery/*`
- Create: `src/app/fa/plans/page.tsx`, `src/app/fa/gallery/*`
- Test: `src/modules/membership/*.test.ts`, `tests/e2e/gallery-access.spec.ts`

**Interfaces:**
- Produces: `hasEntitlement(userId, entitlementCode)`, plan queries and protected gallery delivery.

- [x] Write failing tests for Public assignment and direct unauthorized Exclusive/VIP data and media requests.
- [x] Add Plan, PlanVersion, Subscription, Entitlement, Gallery and GalleryItem models and migration.
- [x] Seed Public, Exclusive and VIP plan versions and non-production benefit configuration.
- [x] Implement server-authorized gallery queries and signed/controlled protected-media delivery.
- [x] Build plans, locked-card and entitled-gallery UI; pass tests and commit `feat: add tiered gallery access`.

### Task 6: Order, payment port and local upgrade

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `src/modules/payments/*`, `src/modules/orders/*`
- Create: `src/app/api/payments/webhook/route.ts`, `src/app/fa/account/subscription/page.tsx`
- Test: `src/modules/payments/*.test.ts`, `tests/e2e/upgrade.spec.ts`

**Interfaces:**
- Produces: `PaymentProvider` port, local adapter, idempotent webhook handler and entitlement activation.

- [x] Write failing tests for integer IRR amounts, invalid transitions, duplicate callbacks and failed payment.
- [x] Add Order, PaymentAttempt and ProviderEvent models with idempotency constraints and migration.
- [x] Implement provider-neutral payment service and deterministic local adapter.
- [x] Connect successful local payment to subscription activation and entitlement grants in one controlled workflow.
- [x] Pass replay and full-upgrade end-to-end tests; commit `feat: add local subscription upgrade`.

### Task 7: Public content, news and offers

**Files:**
- Create: `src/app/fa/news/*`, `src/app/fa/tours/*`, `src/components/content/*`
- Modify: `src/modules/content/*`, `src/modules/seo/route-policy.ts`
- Test: `tests/e2e/public-content.spec.ts`, `src/modules/seo/structured-data.test.ts`

**Interfaces:**
- Consumes: published-content query from Task 4.
- Produces: indexable public news, tour/offer and gallery-preview pages.

- [x] Write failing tests proving drafts are hidden and published items emit correct canonical metadata and structured data.
- [x] Implement reusable cards and detail pages backed by published CMS content.
- [x] Add cache/revalidation behavior driven by route policy and publication events.
- [x] Pass content, accessibility and SEO tests; commit `feat: publish travel content and offers`.

### Task 8: Privacy and account controls

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `src/modules/privacy/*`, `src/app/fa/account/privacy/page.tsx`
- Test: `src/modules/privacy/*.test.ts`, `tests/e2e/privacy.spec.ts`

**Interfaces:**
- Produces: versioned consent ledger, data export request and deletion/pseudonymization workflow.

- [x] Write failing tests for consent evidence, withdrawal, export authorization and deletion with retained financial/audit integrity.
- [x] Add ConsentRecord, DataRequest and RetentionPolicy models and migration.
- [x] Implement account privacy controls and background-job entry points.
- [x] Pass privacy integration tests; commit `feat: add privacy controls`.

### Task 9: Operational readiness and first-user proof

**Files:**
- Create: `src/app/api/ready/route.ts`, `src/lib/observability/*`
- Create: `tests/e2e/first-user.spec.ts`, `docs/runbooks/local-and-release.md`
- Modify: `README.md`, CI workflow files

**Interfaces:**
- Produces: health/readiness checks, structured logs, CI quality gate and repeatable first-user evidence.

- [x] Write the failing first-user test covering registration through entitled gallery access plus admin publication.
- [x] Add readiness checks, correlation IDs, structured error logging and redaction tests.
- [x] Add CI for lint, typecheck, unit/integration tests, Playwright and production build.
- [x] Document backup/restore, rollback, seed safety and external-provider replacement steps.
- [x] Run the complete clean-environment verification and commit `feat: prove first user journey`.

## Self-review result

- The plan covers the Release 1 vertical slice and all fixed decisions in the Build Brief.
- Real-provider credentials, final commercial pricing and legal wording are external inputs; their ports, configuration and safety controls are not deferred.
- The first-user milestone is demonstrable locally without external vendors and remains deployable once credentials are supplied.
