# Travel Shop Refresh Implementation Plan

> Inline execution using superpowers:executing-plans and TDD. User delegated technical choices; no repeated approval loop. Reuse existing dirty feature worktree, preserve four-page work. No commit/push/migration or fabricated commercial facts.

**Goal:** فارسی‌سازی عنوان دسته‌ها، هدر کم‌ارتفاع و کاربردی، سه سکشن با آگهی نمایشی.

**Architecture/Spec:** UI localization by stable storefront/slug; English canonical taxonomy untouched, custom category labels preserved. Locale-aware category presenter reused by header, hero, filter and product card/detail. Travel-only compact header replaces its oversized bridge/masthead, not other storefronts. Pure promotional sections use existing conceptual assets and explicit sample disclosure; no fictional sales, discount, countdown, campaign activation or price mutation. English site currently coming-soon; retain English presentation capability, do not silently launch an incomplete English commerce flow.

**Global constraints:** shared account/cart/search and real main-site links; retain dropdown Escape/focus/click-away and mobile menu; scoped travel CSS, RTL/Vazirmatn; same preview PG53987/run-eOjp4Z unchanged. Browser/independent review prior restrictions remain; no visual acceptance claim.

**Review focus:** localized labels never change IDs/filter slugs; custom Persian labels not overwritten; English view retains canonical English titles; demo offer never becomes real sale/product/stock data; compact navigation never hides account/cart or important links at narrow widths.

## Task1 — Category presentation

- [ ] RED tests `categoryDisplayName(category,locale)` and real StoreCategoryMenu SSR in fa/en, preserved custom labels.
- [ ] Create `products/domain/category-labels.ts`; consume from StoreCategoryMenu (optional locale), CatalogList/Hero, ProductCard/Detail and related category labels. Do not update database names/snapshots.
- [ ] Focused tests GREEN; update old English-only Persian aria expectation to new contract after observing RED.

## Task2 — Compact travel header

- [ ] RED existing header SSR: one brand, public links home/destinations/tours/gallery/stays/souvenirs/jeweli/contact, account/cart/search, localized category links.
- [ ] Create `navigation/travel-shop-header.tsx`; dispatch from StorefrontHeader without conditional hooks. Two compact rows desktop, mobile disclosure. Preserve other headers.
- [ ] Scoped CSS in storefronts.css; focused SSR GREEN. CSS dimensions are design targets, not visually measured acceptance.

## Task3 — Sample promotional sections

- [ ] RED pure SSR three separate sections IDs bestsellers/offers/travel-festival, one labeled demo advertisement each, real CTAs and no purchase/price claims.
- [ ] Create `products/travel-shop-highlights.tsx`; render only on Travel Shop after catalog with in-page jump links before catalog. Existing relevant local conceptual images, accessible alt, no new dependency.
- [ ] Focused and full unit suite, lint/typecheck/build, HTTP actual local page and unchanged filter URLs; same preview database, preserve data. Persian change report includes limits and English coming-soon status. Build scoped stop/restart only if needed.

## Decisions

Latest user request is the spec; previous delegation covers technical choices, not commercial ranking/discount policies. Choose honest labeled ads rather than inventing bestselling products or discount values. Cost: real campaigns/metrics need real source data before being presented as facts. Existing English route remains coming-soon; cost: English commerce is not implied complete by preserving translations.
