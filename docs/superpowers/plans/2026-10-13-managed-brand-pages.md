# Managed brand pages implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans, Native inline authorized; TDD and commit each task.

**Goal:** Published About Eli/Contact pages editable through existing CMS, with correct discovery and SEO.
**Architecture:** Reserved page definitions and centralized content route mapping extend existing Content Domain; public SSR reads publication snapshots; Admin page-slot form reuses the canonical editor/workflow. No new database tables.
**Tech Stack:** Installed Next16/React19/Prisma6/Zod4/Vitest/Playwright.
**Spec:** docs/superpowers/specs/2026-10-13-managed-brand-pages.md

## Global Constraints
- page slugs only about-eli/contact, fa; preserve news/tours API compatibility and publication workflow.
- No fabricated biography/contact data; unpub empty200/noindex, published snapshot metadata/routes/sitemap/search; archived withdrawn.
- Admin/Super Admin before reads and independent actions; retained typed values on controlled errors.
- Preserve owner preview/DB; disposable native tests; no schema/provider/dependency changes.

## Review Focus
- Unauthorized callers must not query page drafts or mutate them (Task3 tests).
- Slug/kind mapping must reject invalid page aliases and preserve news/tours, avoid false sitemap URLs (Task1/2 tests).
- Draft edits and archives must not leak through metadata/search/SSR (Task2/3 tests).
- Actual biography/contact facts cannot be fabricated in initial seed/empty states (Task2 inspection/tests).
- Controlled form errors and mobile keyboard footer/editor navigation remain usable (Task3 browser).

### Task 1: Page definition and route contract
Files: content/domain/pages.ts + tests, content/application/service.ts + input tests.
Interfaces: reserved page slugs/labels, contentPublicPath(kind,slug):string|null; discriminated input schema plus shared editorial edit validators.
- [x] RED tests: known page inputs, unknown/unsafe reserved slugs, locale/old news/tours compatibility, stable paths and unknown kinds.
- [x] Implement minimal domain mapping/validation, focused GREEN + typecheck, commit.

### Task 2: Public pages and discovery
Files: public page reader/component, fa/about-eli/page.tsx, contact/page.tsx, about redirect, footer/fa layout; SEO/sitemap/search integration.
- [x] RED snapshot/metadata/empty/error/escaped copy tests; implement pages and correct route helper usage.
- [x] Extend published search kind pages, add integrity/route tests and run focused/native tests, commit.

### Task 3: Managed page slots and acceptance
Files: admin/pages page/actions/form; CMS editor controlled guard/missing records; admin nav/dashboard; browser/PG/page tests.
- [ ] RED guarded slot creation, immutable route/kind/locale, controlled form state, publish/edit/archive integration.
- [ ] Implement and GREEN focused tests; isolated browser tests public/archive/metadata/search, admin/member and mobile keyboard paths.
- [ ] Lint/typecheck/all units, focused PG/browser and isolated production build; one final fresh reviewer/fix pass; commit and evidence/coverage.
