# Home navigation and storefront taxonomy

Status: Written specification and execution plan approved by owner on 2026-10-19; core implementation delivered; browser/visual acceptance and two minor polish items remain open.
Date: 2026-10-19
Baseline: e5f0e26, branch codex/home-navigation-redesign.

## Intent and approval boundary

The owner approved the conversational design, this written specification, and then the written implementation plan with Native execution: home-only left navigation, complete Jeweli categories, Travel Shop parent/child categories, and genuine cross-category Collections. Implementation was authorized within the isolated worktree and disposable test/preview environments; owner/production migration, merge and deployment were not authorized. Existing storefront identities, home palette, products, URLs and publication safeguards remain protected. The unrelated local-integration report edit is preserved.

## Selected approach and alternatives

Use persisted two-level categories and an independent, curated Jeweli collection model. This supports real filtering and administration without treating Collections as a product type. A navigation-only implementation would leave filters and management inconsistent. A sixth flat Collections category would force products out of their actual types and is rejected. Arbitrary-depth taxonomy and automated collection rules are unnecessary for this request.

## 1. Home header

On desktop home only, retain the centered logo and existing right-side disclosure groups. Place Gallery, Membership, Search, Account, Cart and English on its left, ordered from nearest the logo outwards. Gallery and Membership remain plain white text links; disclosure panels alone retain glass styling. Preserve keyboard navigation, Escape/focus restoration, outside dismissal and route-change closing. At narrow widths Gallery and Membership belong to the collapsed primary menu with no duplicate accessible links. Non-home header layout is unchanged. No hero text, carousel or logo styling changes are included.

## 2. Authoritative category configuration

Maintain one shared typed configuration for navigation, provisioning and tests. English display names below are requested category labels; Persian accessible descriptions can accompany them.

Jeweli roots, in order: Necklaces (`necklaces`), Earrings (`earrings`), Bracelets (`bracelets`), Rings (`rings`), Other (`other`). Collections is a separate navigation destination after Other.

Travel Shop roots, in order:

| Root | Slug | Children: Persian label / stable slug |
| --- | --- | --- |
| Hiking | hiking | بوت کوهنوردی / hiking-boots; وینداستاپر / windstoppers; شلوار کوهنوردی / hiking-pants; کفش ترکینگ / trekking-shoes; گتر / gaiters; باتوم / trekking-poles |
| Camping | camping | چادر / tents; کیسه خواب / sleeping-bags; میز و صندلی / tables-chairs; لوازم آشپزی / cookware; کوله / backpacks; کفش / camping-footwear; لباس / camping-clothing; زیرانداز / sleeping-mats; روشنایی / lighting; ابزار / camping-tools |
| Yoga & Sports | yoga-sports | No invented children |
| Water Sports | water-sports | ماهیگیری / fishing; پدل‌برد / paddleboards; موج‌سواری / surfing; شنا / swimming; قایق / boats |
| Gadgets & Tools | gadgets-tools | No invented children |

Gaiters and trekking poles are separate children. Unspecified subgroups are not inferred. Existing `backpacking` records remain valid legacy categories and addressable through legacy filters; they are not reclassified or exposed as a new sixth primary root. Souvenir taxonomy is unchanged.

## 3. Category persistence and filtering

Extend ProductCategory with nullable parentId and deterministic sortOrder. Use a same-storefront composite foreign key, restricted deletion and an index for parent lookups. Enforce no self-parenting, maximum two levels, no child-as-parent and no cross-storefront parenting in the provisioning transaction; test direct database invariants separately from application checks. Existing IDs/slugs remain stable. Root products remain supported; assigning a child does not require a second product category field.

Provision parent rows before children, idempotently and with audit events. Reject duplicate identities and invalid parent graphs atomically. Do not delete omitted categories or reclassify existing products. Schema migrations are additive and must pass on a disposable database before application to any other environment. Never reset an existing database.

The category query remains backward-compatible: a root returns products whose published category snapshot is that root or a configured child; a child returns that exact child. Filter against published product revisions, never mutable product draft fields. Unknown or malformed categories produce a clear invalid-filter state without falling back to all products. Navigation and grouped filter controls expose the same hierarchy. Hero quick links show roots, not every child. Administration shows hierarchical choices and preserves legacy assignments. Category structure is operator-managed audited configuration, not an unpublished editorial product field.

## 4. Jeweli Collections

Add an independent collection aggregate with stable ID/slug, title, description, optional public cover, ordered product membership, workflow state, optimistic version and immutable revisions. A join table stores draft membership; a published revision stores the ordered product IDs and approved collection metadata. Do not embed mutable product descriptions or prices in collections. Only JEWELI products may be attached; a product may belong to multiple collections and retains its own category. Validate duplicates, storefront and media visibility on save and publication inside transactions.

Public destinations: `/fa/jeweli/collections` and `/fa/jeweli/collections/[slug]`. List/detail pages read only published collection snapshots. On each read resolve members through the existing published-product projection: unpublished or archived products never leak through an older collection snapshot. Empty collections display an honest empty state. Draft collections are not public; missing/archived slugs return 404. Publishing requires at least one currently published eligible product. Later product archival can legitimately leave a published collection empty.

Use the existing editorial authorization and workflow policy, including reviewer/author separation where that policy requires it; do not invent a weaker role check. Provide a dedicated collection manager linked from the admin navigation, with create/edit, member selection/order, preview and workflow actions. Every mutation requires server-side authorization, existing CSRF/session protections, optimistic concurrency and an audit event. Public revisions change only after explicit publication; edits to published collections retain the last published version until republished. Publication validates the reviewed version and locks or otherwise serializes relevant membership references to prevent a stale-validation race. No seeded products, fake collections or fabricated purchase availability are introduced.

## 5. Compatibility and affected areas

Affected: navigation components/CSS and tests; product category configuration, provisioning, Prisma schema/migration, domain validation, published catalog queries, catalog hero/filter controls, admin product selection; new collection domain/repository/admin/public routes; related SEO metadata and test fixtures. Existing storefront shells and product publication contracts remain authoritative. No checkout, pricing, stock, account, tour, stay or souvenir behavior changes are authorized.

Do not rewrite historical published snapshots. Existing snapshots without collection information remain valid because collection membership is separate. Preserve product revision identity and public product URLs. Collection routes must take precedence over the existing product slug route; reject/reserve conflicting Jeweli product slugs such as `collections`, with an explicit pre-migration collision check. If any such existing product is found, stop for an owner-approved URL compatibility decision rather than renaming it silently.

## 6. Verification and delivery acceptance

Before code, approve this specification and the subsequent implementation plan. Implement with regression tests first. Verify:

- Home desktop link positions, centered logo, mobile single-link visibility, keyboard/disclosure behavior and unchanged non-home layout.
- Exact root order and every specified child; no invented subgroups; legacy category links remain valid.
- Idempotent provisioning, stable identities, atomic invalid-graph rejection, same-storefront constraints and safe migration on populated fixtures.
- Root/child filtering over published snapshots, unknown query handling and no draft leakage.
- Collection membership across product types, ordered rendering, draft/published isolation, authorization, workflow, concurrency, media validation, archival and empty/missing states.
- Existing catalog, cart and product publication tests remain green; typecheck, lint, production build, unit and database suites pass.
- Browser verification at desktop/mobile widths, including header overflow and collection/category interactions. Record unexecuted checks explicitly.

Deliver a versioned change report listing files, migration/provisioning commands, actual test evidence and access limitations. Do not claim local integration, production readiness or production database changes unless independently executed and verified. Deployment, external push, new collections content and product reassignment are not implicit approvals.

## Change log

- 2026-10-19: Initial specification committed as c5eb64a.
- 2026-10-19: Recorded the owner's explicit written-spec approval; no product code or database changed.
- 2026-10-19: Recorded plan/Native execution approval and implementation status; requirements unchanged. See docs/implementation/storefront-taxonomy-v0.1.0.md for evidence, review fixes and open acceptance items.
