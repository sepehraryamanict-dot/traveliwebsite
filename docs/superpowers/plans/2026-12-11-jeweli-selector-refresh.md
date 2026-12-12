# Jeweli selector and landing refresh

Goal: implement the user's current request in the existing official preview: crop approved model under the chest, black/grey/white shirt switching, necklace choices beneath image, clearly labelled temporary necklace samples, brand-first Jeweli page with day/night identity.

Spec: approved `docs/jeweli-design-v1-2026-12-11.fa.md` in parent structure documents plus latest user instruction. This task is the visual storefront, not activation of production deposits or custom-order commerce.

Execution: inline in existing owner-approved linked worktree, no separate environment and no automatic commit of unrelated changes.

- [x] Prepare imagegen shirt-color variants and three transparent conceptual necklace samples; preserve original source. Copy assets into public/images/jeweli with prompt/source record. Final crop uses fixed 5:4 object-position:top to retain the under-chest edge. Existing Eli campaign image supplies brand hero, labelled illustration.
- [x] Add typed replaceable sample manifest and selection reducer. Tests first: switching shirt preserves necklace; switching necklace preserves shirt; reset and invalid IDs cannot select another product; samples never have purchase destinations.
- [x] Implement responsive client selector: model image → color buttons → necklace buttons underneath. Name/image consistency, image-failure state, keyboard buttons, visible selected states and screen-reader announcement. Samples have no cart/payment actions.
- [x] Compose independent Jeweli landing from existing published catalog, taxonomy and collections. Keep filters, pagination, invalid category state, ProductCard publication guarantees and independent collection route. Leave dirty shared CatalogList unchanged.
- [x] Add scoped Jeweli day/night shell using homepage theme hook, #101d30 navy at night, light studio day. Brand first, selector second, categories, actual collections, catalog, story and Eli organic design. Guide/customer experience remain product-level. Preserve existing header/services links.
- [x] Run targeted tests, suite, typecheck and touched-file lint. Browser verify official port3000 at390px and1440px, all3 colors and necklace changes, sample non-purchasability, theme persistence and category navigation. Fresh final review of only this change; fix findings. Targeted13 passed; full suite674 passed/7 failed in six other files, detailed in implementation report.

Verified source before edits: port3000 PID9252; Next server path points to souvenir-shop, the physical checkout behind owner-approved traveli website junction. No database migrations or seeds in this visual task.

Assets completed and browser checked. Reference source is outputs/jeweli-design-2026-12-11/necklace-model-base-v1.png in parent workspace. The tighter imagegen crop was superseded by rendering the approved full reference and its aligned color variants through the exact under-chest frame. See docs/implementation/2026-12-11-jeweli-refresh.fa.md for assets, generation prompts and QA evidence.
