# TRAVELI Codex Build Brief v1.0

Date: 2026-10-05  
Status: Release 1 implementation baseline  
Product owner direction: begin implementation now; do not defer buildable work for further document review.

## 1. Authority and source order

When sources disagree, use this order:

1. This Build Brief for Release 1 implementation choices.
2. `TRAVELI INTEGRATED SOURCE v1.4/TRAVELI DECISION LOG v1.4.docx`.
3. `TRAVELI INTEGRATED SOURCE v1.4/TRAVELI BACKEND CONTRACT v1.4 CANONICAL.docx`.
4. `TRAVELI INTEGRATED SOURCE v1.4/TRAVELI MASTER BLUEPRINT v1.4.docx`.
5. `TRAVELI INTEGRATED SOURCE v1.4/TRAVELI COMPONENT LIBRARY REFERENCE v1.4.docx`.
6. `TRAVELI INTEGRATED SOURCE v1.4/TRAVELI ACCEPTANCE CHECKLIST v1.4.docx`.
7. Other v1.4 documents as supporting context.

Do not stop implementation because a lower-priority source contains historical or pending language. Record a conflict and follow the higher-priority source.

## 2. Fixed Release 1 decisions

- DEC-P0-013: Persian is the initial live locale under `/fa`. English buttons remain visible in English and route to `/en/coming-soon`. Locale handling must be implemented in routing and backend-facing contracts now.
- DEC-P0-014: Public, Exclusive and VIP account tiers are part of Release 1. Access is enforced by server-side entitlements.
- DEC-P0-015: Use an internal CMS inside the Modular Monolith. The Content Domain is authoritative. Persistence, media and preview are behind replaceable repository/service interfaces.
- DEC-P0-016: Use route-class rendering. Public indexable routes use SSG or SSR; authenticated/admin pages may use dynamic rendering. Every public route declares canonical URL, indexation, cache policy and structured-data type.
- DEC-P0-017: Node.js is the default server runtime. Edge runtime is permitted only after a measured need and a compatibility test. Use Server Components by default and Client Components only for browser interaction.
- DEC-P0-018: Define provider ports now and implement local/test adapters now. Select and connect a real provider immediately before the first feature that requires external delivery. Domain code must not import provider SDKs.
- DEC-P0-019: Release 1 is single-settlement-currency. Store monetary amounts in integer minor units plus ISO currency code; never use floating point. The deploy-time currency is configuration, with `IRR` as the initial development default. Display may use تومان copy while stored value remains IRR. Tax, refund and invoice rules are explicit policies, not hard-coded arithmetic.
- DEC-P0-020: Use a strict privacy baseline globally: explicit consent records, purpose/version/timestamp evidence, export, deletion workflow, retention configuration and least-data collection. Legal copy remains subject to legal review, but the technical controls are not postponed.
- DEC-P0-021: Release 1 has no user-facing generative AI dependency. Keep an optional provider-neutral AI port, disabled by default. Core journeys must work without AI.
- DEC-P0-022: Use tiered operational objectives. Critical identity, entitlement and order paths target 99.9% monthly availability; public content targets 99.5%. API p95 target is 500 ms excluding third-party latency; public web Core Web Vitals target LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1 at p75. Transactional data target RPO ≤ 15 minutes and RTO ≤ 4 hours. These are engineering targets, not customer contracts.

## 3. Required stack and architecture

- Next.js 15+ App Router, TypeScript strict mode, React and Tailwind CSS.
- Node.js runtime by default.
- PostgreSQL with Prisma migrations.
- Modular Monolith with modules for Identity, Membership, Content, Gallery, Offers/Tours, Orders/Payments, Notifications and Audit.
- Server-side authorization for every protected action.
- Provider ports with local adapters for email, payment, media and analytics so development never waits for vendor procurement.
- Docker-based local PostgreSQL; application must also run through documented local commands.
- Automated unit, integration and end-to-end smoke tests.

## 4. First production-shaped vertical slice

Build this complete journey before expanding breadth:

1. A visitor opens `/fa` and sees the Persian landing page, public navigation, public gallery previews, travel news and offer cards.
2. English navigation buttons route to `/en/coming-soon`.
3. The visitor registers, signs in and receives the Public tier.
4. Protected Exclusive/VIP gallery items are visible as locked, but their protected media URLs and data are not returned to unauthorized clients.
5. The user sees Public, Exclusive and VIP plans and can start an upgrade using a local payment adapter.
6. A successful local payment webhook activates a subscription idempotently and grants server-side entitlements.
7. The user can open the entitled gallery.
8. An authorized admin creates content, reviews it, previews it and publishes it through the internal CMS.
9. The public page renders the published content with canonical metadata, sitemap/robots behavior and structured data.
10. Audit events exist for authentication-sensitive actions, content workflow transitions, subscription changes and entitlement grants.

## 5. Work that must be built now

- Repository, CI checks, environment validation and local database startup.
- Database schema and migrations for users, sessions/accounts, roles, plans, plan versions, subscriptions, entitlements, content, revisions, media metadata, orders/payments and audit events.
- Authentication, authorization and seeded admin account workflow.
- Persian shell, responsive navigation and English coming-soon route.
- Internal CMS workflow, preview token and optimistic-concurrency protection.
- Membership tiers and server-side entitlement checks.
- Public and protected gallery behavior.
- Travel news and tour/offer publishing.
- Provider interfaces and deterministic local/test adapters.
- SEO route matrix, metadata, canonical links, sitemap, robots and structured data.
- Consent ledger, export/delete workflow skeleton and configurable retention jobs.
- Structured logging, health/readiness endpoints, error handling, backups documentation and smoke tests.

## 6. Items that may wait without blocking the first user

- Real payment, email, CDN, map and analytics vendors; local adapters must already exist.
- English content translation beyond `/en/coming-soon`.
- User-facing generative AI.
- Multi-currency settlement.
- Native mobile applications.
- Advanced personalization, recommendation ranking and supplier integrations.
- Final legal wording and production commercial prices; use clearly labelled seed configuration in non-production.

These are deferred integrations or commercial inputs, not deferred architecture. Interfaces, data constraints and tests required to add them safely are part of the current build.

## 7. Definition of the first-user milestone

The milestone is complete only when a clean environment can run migrations and seeds, the application passes lint/typecheck/tests/build, and an end-to-end test proves registration, login, Public tier creation, locked protected content, local upgrade, idempotent entitlement grant, entitled gallery access and admin publication. No feature may be marked complete solely because its UI exists.

## 8. Codex execution instruction

Read this brief first, then the six primary v1.4 documents listed in section 1. Create a Git repository if none exists, write an implementation plan with exact files and tests, and implement the vertical slice task-by-task using test-driven development. Do not resume broad document auditing unless a concrete code decision is genuinely impossible from this brief. When an external credential is unavailable, implement and test the provider port plus local adapter and continue.
