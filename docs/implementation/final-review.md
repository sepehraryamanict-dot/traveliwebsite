# First-user whole-branch review

Date: 2026-10-12 (Asia/Tehran). One fresh-context gpt-6-astra reviewer performed a read-only review of all modules and Task 9 working changes. Review found no Critical issues; it requested changes for two Important issues and one initially Minor issue. The author graded the latter Important by user impact and completed one TDD fix pass.

| Finding | Reproduction evidence | Change | Focused result |
| --- | --- | --- | --- |
| Guest selects paid plan and reaches application error | guest-upgrade browser test failed with AUTH_REQUIRED | Redirect unauthenticated subscription page to login | Browser test passed |
| Callback creates active subscription after deletion | Real PostgreSQL row-lock interleaving accepted callback after pseudonymization | Acquire the privacy worker's user lock, then re-read deletedAt before activation | Concurrency test passed; paid replay tests passed |
| Edited draft prevents withdrawing the live snapshot | Archive/stale revision integration assertions failed | Permit admin archival of an existing published snapshot, retain CAS, add editor control | CMS integration passed; draft never needed republication |

## Scope decisions retained

- Real providers, commercial provisioning, tax/refund/invoice policy and legal retention remain external launch inputs explicitly allowed by the Build Brief. Cost if wrong: implement the selected adapter/policy and provision approved data before launch.
- Real deployment, backup recovery, load targets and Core Web Vitals were not measured here. Cost if wrong: run operational drills and performance measurements before public launch.
- Final clean build and full-suite acceptance remain the author's execution gate; the reviewer did not run tests. Cost if wrong: do not claim milestone completion until all gates are green.
- An exhaustive vulnerability audit was not part of this correctness review. npm audit reports eight high findings; omit-dev still reports three in Prisma/config/deepmerge-ts because the CLI is retained by the client's peer dependency graph. Cost if wrong: remediate and verify the production dependency package before launch. No forced downgrade was applied.
- Supporting artwork was not compared against rendered screens. Cost if wrong: perform a dedicated visual fidelity pass; current evidence covers functional browser behavior, responsive shell and technical SEO.
- The payment/deletion race was graded as inconsistent subscription lifecycle state, not as proven protected-gallery disclosure: gallery authorization also rejects deleted users. Cost if wrong: further test concurrent delivery and cancellation when wiring remote media/providers.

No reviewer-reported minor was silently dropped; the draft-snapshot issue entered the fix pass. The author did not request a second review; reproducing tests and the final clean suite are the acceptance evidence for the changes.
