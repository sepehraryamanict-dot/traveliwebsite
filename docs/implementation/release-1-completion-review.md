# Release 1 completion: fresh final review

Read-only reviewer: /root/release_completion_final_review. Range7c9c7c2..3afab99, approved completion spec/plan and ledger. No Critical finding. Two Important findings accepted at their reported severity:

1. Photo webhook allocated unauthenticated body before local-provider guard and checked UTF16 characters instead of bytes. Five route regressions failed before implementation. Guard now precedes input; declared size and streamed bytes are bounded16KiB, overflow cancels reader, strict streamed UTF8 preserves split characters.
2. Public offer text and purchase review were independent publication reads. Concurrent publication could display old terms while confirming a new digest. Page regression failed with old public/new reviewed revision. Purchase now requires matching revision IDs; otherwise explicit full-document refresh feedback replaces confirmation. Previously acquired rights still link to their immutable receipt.

One Minor deferred: shared receipt on Admin photo-order detail displays an owner-only download link which correctly refuses another owner. Cost: a confusing denied click; a future presentation-only context flag can hide it. No permission expansion is approved.

Reviewer declined the following scopes; each is a costed ruling in the implementation ledger: real provider integrations, commercial/legal rights and terms, production infrastructure/capacity, production recovery objectives, arbitrary privileged SQL writers, unchanged legacy webhook bodies, and final runtime acceptance not yet executed at review time. Reviewer verdict: with fixes; no production-readiness certification. Final acceptance requires the separately recorded fresh whole gate, source equality, owner smoke and visual inspection.
