# Photography Gallery Audit and Requirements

تاریخ: ۲۰۲۶/۱۲/۰۱ — قبل از تغییر کد، اسناد و وضعیت واقعی پروژه بررسی شد.
محدودهٔ مالک: زیرساخت و امکانات گالری؛ حفظ طراحی بصری موجود. تأیید بعدی مالک فقط شامل آماده‌سازی Schema و SQL برای بررسی است، بدون اجرا.

## A Technical baseline
| Item | Verified value |
|---|---|
| Repository | https://github.com/sepehraryamanict-dot/traveliwebsite |
| Local branch | codex/sync-local-2026-11-21 |
| Local HEAD | ccbd1dfca5c73fc7dcfc857cceb4d4db5676d135 |
| Remote main | 2fd681eb8f3cd32da6b910ae65011b6f0bbbb8d7 — Initial TRAVELI source import |
| Working tree | Modified before this task; existing gallery, homepage, souvenir and runtime changes preserved |
| Next.js / React | 16.3.8 / 19.3.0 installed |
| TypeScript / Styling | 6.0.3 / Tailwind 4.3.3 + CSS Modules |
| UI | Custom shared components and Phosphor icons; no shadcn/ui directory |
| ORM / DB | Prisma Client 6.19.3 / PostgreSQL; official recovered runtime port 53987 |
| Auth | Better Auth 1.7.7; central membership entitlements |
| Official preview | http://127.0.0.1:3000/fa/gallery; existing listener reused |
| Brand | Existing logo, Vazirmatn, globals.css tokens, navigation/footer and gallery CSS |
| Tests | Vitest, isolated PostgreSQL integration setup, Playwright |

## B Gallery baseline
- Route /fa/gallery is a server component with client toolbar. Existing query contract access/category/q.
- GalleryHero and GallerySelections are existing owner-approved static editorial selections. Their images are conceptual/generated, recorded in gallery-approved-2026-11-23.md; they are not verified commercial photo records.
- galleryItems reads GalleryItem joined to Gallery and resolves central hasEntitlement before returning a protected body/media route. Guest receives no VIP/Exclusive media URL.
- /api/gallery/[id]/media uses protectedMediaKey and LocalMediaProvider, serving a labeled local SVG sample for allowlisted keys. It is not real object storage or a processing pipeline.
- Existing /fa/gallery/[id] is a published photo-offer/license page. Before this task, entries without offers had no detail page.
- /api/photos/licenses/[id]/download is the existing original-download gateway. No changes to gateway, ownership, payments or membership lifecycle in this task.
- Existing categories.ts contains 19 working categories as a static record; GalleryItem only stores nullable categorySlug.
- GalleryItem has no publicationStatus, publishedAt, featuredOrder, tags, EXIF metadata or Destination relationships. Do not claim latest/featured published ordering or photo geography exists.

## C Reuse inventory
Reuse GalleryHero, GallerySelections, GalleryToolbar, galleryItems, hasEntitlement, protectedMediaKey, LocalMediaProvider, photoOfferReader, existing photo checkout, pageMetadata, shared button/surface/focus styles, official fonts/logo/header/footer. Extend existing detail route. New specialized card/preview/filter-summary components use existing styles rather than a second design system.

## D Requirement matrix from all nine documents
| Document | Gallery requirement | Implementation boundary |
|---|---|---|
| 001 Product Charter 1.0 | Collection/category/membership/license/ownership separate; public previews, premium discovery, narrative integration | Preserve existing domains; no invented prices, ownership or relationships |
| 002 Membership & Access 1.0.0 | Server entitlement authority; VIP lifetime, Exclusive one year + lifetime VIP; authorized variants only | Reuse authority; no lifecycle or preview-policy change. Full matrix awaits actual derivatives and membership verification |
| 003 Taxonomy & Atlas 1.0 | 19 working categories, dynamic management; one primary + related central destinations; map/gallery synchronization | Existing category filters retained; dynamic taxonomy and geography proposed for review, no fake map/photo coordinates |
| 004 Commerce 2.0 | Central commerce; published real offers only; independent licenses/ownership; contracts govern sold Exclusive display | Preserve existing offer/checkout/gateway. Auction/ownership/refund rules not implemented here |
| 005 Database 1.0 | Extend actual models; no duplicate central entities; dynamic categories/publication/destination references | Review-only additive proposal extends GalleryItem; active schema and database untouched |
| 006 UX/UI 1.0 Approved | Editorial Hybrid, dedicated collections, Hybrid Smart Cards, adaptive detail, standalone Atlas and synchronized map, secondary card purchase | Preserve approved visual; implement reusable interaction, dedicated collection routes and no-offer detail; Atlas is an explicit entry state |
| 007 API/Storage 1.0.0 Approved | Shared MediaAsset; S3 abstraction; real embedded watermark/blur; private original gateway | No provider selection, uploads or pipeline. Local SVG samples stay identified. No original URLs introduced |
| 008 QA 1.0.0 Approved | Real executions/evidence; states; responsive, security, accessibility; distinguish release readiness | Baseline + new unit/browser/integration/build/lint/type evaluation with exact results in delivery report |
| 009 Master Guide 1.0.0 | Audit first, then unblocked gallery work; incremental implementation; immutable financial records | Executed in official worktree, no commit/push, no broad refactor, no data writes/migration |

## E Approved decisions
Editorial Hybrid; central landing plus dedicated collection pages; Hybrid Smart Cards; Adaptive Cinematic + Structured detail direction; standalone Atlas plus synchronized map as target; purchase primarily on detail and secondary on card. Preserve Modular Monolith and central MediaAsset/Destination/User/Membership/Commerce. Membership, license and ownership are independent. S3-compatible provider abstraction, secure private gateway, real derivatives, no CSS-only protection.

## F Conflicts and unresolved decisions
- Documents 001 §24, 004 §21.3 and 009 §2.3 explicitly flag Constitution §189 (Exclusive Membership represents ownership) as conflicting with independent ownership. No ownership implementation or constitutional edit made; approval required for reconciliation.
- Document 003 §6 requires exactly one primary Destination; 005 §6.2 says at most one; 003 §20.3 leaves unknown-location publication cases open. Proposal enforces at most one in SQL and reserves publication validation/backfill policy for review.
- Working category list still pending freeze; initial concepts in the master prompt do not replace the actual 19-category working taxonomy.
- Storage/CDN/scanner provider, upload limits, RPO/RTO and actual derivative processing are unresolved operational inputs.
- Renewal, transfer fee, refund/credit expiry and auction parameters remain open. No defaults invented.
- Product docs 001–005 include review-draft status; explicit owner task authorizes unblocked implementation, not unresolved business decisions.

## G Scope checklist
- [x] Read all nine supplied Photography documents and extract Gallery requirements.
- [x] Audit current repository, dirty tree, assets, routes, models, entitlements, gateway and test setup before modifications.
- [x] Preserve visual hero/selections and existing unrelated edits; capture before screenshots.
- [x] Implement reusable cards, protected-preview viewer, active filter removal/counts, real collection destinations, no-offer detail and route states.
- [x] Prepare schema and migration for review only, outside active Prisma migration directory.
- [x] Evaluate tests/build/lint/typecheck and capture responsive evidence; exact outcomes in delivery report.
- [ ] Dynamic taxonomy administration/publication lifecycle/primary+related Destination — requires approved schema/backfill/cutover.
- [ ] Real latest/featured photography and linked editorial stories — requires published catalog data and real relationships.
- [ ] Full map/gallery synchronization — requires verified photo/Destination linkage.
- [ ] Real authorized blur/watermark/low-res derivatives — requires shared media pipeline/provider.
- [ ] Production performance, full WCAG audit, full membership matrix, operational recovery and release acceptance.

## H Baseline tests
Before code changes: npm test — 580 passed, 2 failed out of 582. Failures: src/components/navigation/site-frame.test.ts (souvenir shell expectation), src/components/products/catalog-hero.test.ts (legacy souvenir hero expectation). These are pre-existing and unrelated. Do not silently change those tests to force a green suite.

## I Risks
The existing catalog lacks publication gating and uses local sample media; this stage cannot be described as a full production Photography platform. Existing all-items read/search is unbounded; production pagination/search belongs to the reviewed catalog implementation. Generated editorial imagery must be replaced/approved as preview content before a real-photography launch. Preserve fail-closed original storage and do not infer ownership from membership. Avoid running the broad default E2E setup against the official database; this task uses a dedicated read-only browser test configuration with no seed/admin mutations.
