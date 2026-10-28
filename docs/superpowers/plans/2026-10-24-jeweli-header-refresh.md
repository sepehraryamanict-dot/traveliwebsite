# Jeweli Header Refresh Implementation Plan

> Inline superpowers:executing-plans + TDD. Continue owner's delegated technical decisions, reuse existing feature worktree, preserve prior changes. No new commits/push/schema changes or browser restriction bypass.

**Goal / Spec:** latest user asks Persian menu categories, refined compact Jeweli header, prettier Persian category typography and links to Traveli pages. Preserve navy #083D60, turquoise #2BCEC6 and gold #c7a45a identity. Scope is header/category presentation; no new rating/compare, promotions or product policy inferred.

**Execution status:** Tasks1–3 completed locally with17focused/466unit green, lint/typecheck/build0 and final HTTP200 checks. Same preview DB preserved. Visual/E2E/independent acceptance remains Unperformed/Open; see Persian report1.0.0 and ledger for evidence. No commit/push/merge.

**Architecture:** extend categoryDisplayName with JEWELI fa/en labels, leaving stored taxonomy/IDs untouched. StoreCategoryMenu localizes Collections while preserving its real /collections route, never a product filter. Add independent JeweliHeader dispatched by existing StorefrontHeader; no conditional hooks. Two compact rows, turquoise main bar + navy category bar with restrained gold details, Vazirmatn600/700 for Persian categories, existing Georgia for English wordmark only. Responsive menu with shared account/cart/search, real site links and existing English coming-soon boundary. CSS scoped to Jeweli only.

**Review focus:** all six category links and filters stable; Collections not made category; English labels retained; no shared-storefront CSS regression; no generic product compare/rating navigation added to Jeweli.

## Task1 — Locale presentation

- [ ] RED existing Rings expectation updated to Persian; new fa/en SSR menu assertions for five categories + collections and custom name preservation.
- [ ] Extend category-labels.ts; localize Collections menu route using base; existing CatalogList/Card/Detail presenter now covers Jeweli too, hero receives localized names. Localize collection back-link.
- [ ] Focused tests GREEN, persisted taxonomy still English.

## Task2 — Header and typography

- [ ] RED StorefrontHeader SSR asserts home/destinations/tours/gallery/stays/equipment/souvenirs/about/contact plus account/cart/search and a single logo, no /compare.
- [ ] Add navigation/jeweli-header.tsx and dispatcher; preserve all other headers. Mobile disclosure, Escape/focus/click-away and navigation close; Vazirmatn categories in header/hero/filter.
- [ ] Scoped CSS and focused GREEN. No extra font/dependency download.

## Task3 — Verification and handoff

- [ ] Whole npm test maxWorkers2, lint, typecheck, build; safe scoped Next stop/restart if necessary with same PG53987/run-eOjp4Z.
- [ ] HTTP home Jeweli, rings filter, collections and Travel Shop; visible Persian labels and shell isolation; preserve old row hashes. Browser visual/E2E/independent acceptance unperformed, not replaced by SSR.
- [ ] Persian change report with exact evidence and decisions. No inferred production/Freeze/commit/push.
