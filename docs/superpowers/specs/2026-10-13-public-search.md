# Basic public discovery

Authority: Release 1 Build Brief and governing Decision Log require basic search. Acceptance checklist §15 requires input, accuracy, empty/no-result/error states, pagination/filter/sort and exclusion of draft/unauthorized/member-protected content. Backend contract §4.24 requires a replaceable search provider, not automatic new database indexes. Owner authorized continued Native implementation, asking only for missing business facts; none are needed for this slice.

Implement `/fa/search` with a GET form, Persian brand styling and public navigation. Search only implemented entities: news, tours, Jeweli, travel-shop and genuinely anonymous-public gallery (`gallery.public`, locale fa). Journey/Experience/Destination engines remain separate gaps, not fabricated results. Search is anonymous-public and identical across roles; no membership enrichment.

Port: `PublicSearchProvider.documents(): Promise<SearchDocument[]>`. Local adapter returns only live content/product snapshots and a narrow public gallery projection. It never queries gallery protectedBody or VIP/Exclusive gallery rows. Documents include stable type/id, title, searchable public text, app-generated href and optional publication date. Gallery links target stable article anchors.

Queries: q trims and normalizes Persian/Arabic ی/ک, diacritics and spacing; 2–100 Unicode characters; empty input loads no provider. Duplicate/malformed q/type/sort/page yields a controlled validation message and no provider calls. Type all/news/tours/jeweli/travel-shop/gallery; sort relevance/newest; page positive integer ≤10000; page size 12. All normalized terms must match; title matches rank above body; ties deterministic. No regex interpretation, SQL fragments or raw HTML. Excerpts max160 characters. Unknown tracking parameters ignored. Out-of-range pages show return-to-first-page action. No per-query audit/log retention.

Private publication pointers remain authoritative even while a draft changes. Gallery previews only; original entitlement/media handlers remain authoritative. The local provider enumerates public documents using existing repositories; adequate for current bounded seeded content, not a scale/performance certification. Provider can be replaced without changing UI/query behavior.

All search pages noindex/follow false with canonical `/fa/search`. Force-dynamic server page, safe generic provider failure state, no database exception or protected query content in UI/logs. GET controls retain valid query/filter/sort; pagination preserves them.

Native, TDD, one commit per task, focused checks before completion, one final independent reviewer. Keep existing owner preview/database at 3000/55567; tests use disposable clusters/3001. No dependency or schema change, no seed overwrite, approved colors #5EE6ED/#F579D8/#FBC448 and white.
