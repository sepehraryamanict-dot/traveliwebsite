# Public search implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Native execution authorized by owner.

**Goal:** Discover existing public content/products/gallery without leaking drafts or membership content.
**Architecture:** Pure validated query/ranking service consumes a replaceable public-document provider. Existing snapshot repositories supply local adapter; dynamic server page renders GET controls and stable links.
**Tech Stack:** Installed Next16/React19/TypeScript/Prisma/Vitest/Playwright, no new dependencies.
**Spec:** docs/superpowers/specs/2026-10-13-public-search.md

## Global Constraints
- Anonymous-public results only; no membership enrichment; gallery.public/fa narrow projection, no protectedBody.
- q 2–100 normalized Unicode characters, raw safety cap400; page 1–10000, page size 12; duplicate/explicit empty control fields invalid, no provider on empty/invalid input.
- Types all/news/tours/jeweli/travel-shop/gallery; sort relevance/newest; canonical /fa/search, always noindex.
- Existing publication snapshots win over draft changes; approved palette and Native commits/tests; preserve live database.

## Review Focus
- Persian variants and literal metacharacters must not cause regex/SQL execution or lose correct term matching (Task1).
- Draft editing, archived content and privileged gallery strings must not enter public documents (Task2).
- Invalid/repeated URL parameters must not trigger public scans or error disclosure (Task1/3).
- Sort ties and out-of-range pagination must retain query context and deterministic order (Task1/3).
- Mobile menu addition must remain keyboard reachable and avoid overflow (Task3).

### Task 1: Query and provider contract
Files: src/modules/search/search.ts, search.test.ts.
Interfaces: SearchDocument, PublicSearchProvider, parseSearchQuery, searchPublic, searchHref.
- [x] Write failing tests for normalization, literal matching, empty/invalid no scans, filter/ranking/newest/ties, pagination and retained URLs.
- [x] Run focused Vitest RED; implement pure service; run GREEN and commit.

### Task 2: Safe local document adapter
Files: src/modules/search/local-provider.ts, tests/integration/public-search.test.ts.
Interfaces: implements PublicSearchProvider with existing publishedContent/products; narrow gallery query.
- [x] Write real-Postgres tests for sample products, draft/archived exclusion, snapshot retained on draft edit and no protected gallery projection.
- [x] Run RED; implement adapter; focused native integration GREEN, typecheck and commit.

### Task 3: Search page and navigation
Files: src/app/fa/search/page.tsx, page.test.ts; public-navigation.tsx; gallery/page.tsx stable IDs; route-policy.ts; tests/e2e/public-search.spec.ts.
Interfaces: consumes Task1 query/service and Task2 provider; GET q/type/sort/page; noindex metadata; generic error state.
- [x] Write failing page/SEO tests, implement page, nav and anchor, run focused GREEN.
- [x] Browser tests in isolated snapshot: guest search, filters/sort/pagination, no protected/draft strings, mobile navigation/overflow and errors/empty input.
- [x] Lint/typecheck/unit + focused PG/browser + isolated production build; one independent final review, regressions if needed, commit and preserve evidence.
