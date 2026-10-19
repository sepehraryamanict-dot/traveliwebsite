# Release 1 local software acceptance — 2026-10-15

Approved local Release1 software construction is accepted at100%,0% required local implementation remaining. Scope follows the Build Brief and approved completion spec: Core Product plus Limited Commerce, Persian interfaces and deterministic replaceable adapters. External commercial launch has its own inputs; the whole Master Blueprint is not represented as implemented.

Runtime input commit:787768d on codex/release-1-completion, continuation base7c9c7c2. Tasks1–5 were accepted separately; Task6 completes fault recovery, fresh review, regression and packaging.

## Fresh complete execution

An uninterrupted npm run verify:clean completed2026-10-15T16:53:18.219Z. A new installation at C:/Users/weedo/AppData/Local/Temp/traveli-web-clean-kb6dZh ran every one of13 stages with exit0. Node v24.19.0; pinned lockfile installation, no dependency downgrade or skipped gate. npm preferred integrity-checked cached artifacts while retaining network fetches for missing data and audit.

| Gate | Observed result |
| --- | --- |
| npm ci, Prisma generation, lint, typecheck | All exit0 |
| Unit tests |237 cases,65 files |
| Real PostgreSQL integration |78 cases,19 files |
| Cold restore |1 case;12 migrations and retained financial/license/refund evidence |
| Browser acceptance |46 cases,20 files,each file exactly once in5 groups:9+8+12+8+9 |
| Production build | Exit0;51 seconds |
| Independent discovery |105 test files;65+19+1+20,no other test files outside those groups |
| Exact final source comparison |376 nondocument inputs match the tested snapshot byte for byte |
| Fresh owner preview |13 account checks plus10 photo/Admin checks passed |
| Fresh visual inspection |390px account,Admin photo form and acquired-license library images inspected; keyboard/width assertions retained |

[Full execution receipt](C:/sepehr/traveli/traveli-web/docs/implementation/evidence/2026-10-15-release-1-completion/task6/final-clean/result.json), [tested input hashes](C:/sepehr/traveli/traveli-web/docs/implementation/evidence/2026-10-15-release-1-completion/task6/final-clean/tested-inputs.json) and all13 original command logs are retained alongside the three mobile images and owner checks. Documentation was updated after execution; only documentation and generated next-env.d.ts are excluded from the final input comparison. The initial whole snapshot hash is d5a5860891fb0cbce0ae163da6d62e13d4a40533492184b9f6b11f2d0080511f.

## Reliability and review

Physical and digital refund fault injection interrupts database apply after provider success. Retrying retains the persisted refund identity, applies one provider effect and one stock/license effect, and keeps the original paid financial record. This resolves the earlier physical-operation deferred fault-injection Minor.

One fresh reviewer inspected7c9c7c2..3afab99. Both Important findings were reproduced RED then fixed GREEN in one pass: guard/bound photo callbacks before reading unauthenticated bytes, and prevent purchase confirmation when displayed publication and reviewed revision differ. No Critical finding was reported. The full237-unit suite,typecheck and lint passed after fixes.

Fresh runtime acceptance then exposed cold development compilation accumulating beyond the unchanged60s account journey deadline. Trace summaries and original failures are retained. Existing readiness now includes the new account/photo modules; account-navigation preconditions use the real signup HTTP endpoint while the independent first-user test still exercises UI registration. All original account assertions remain. A business-alert locator was scoped to main to exclude Next's route announcer. Cold account rerun passed35.0s/14.8s; final full account journey passed27.6s. No timeout was raised, assertion removed or acceptance test skipped.

One Minor remains deferred: an Admin viewing somebody else's active photo order sees an owner-only download link; authorization correctly refuses it. Cost: a misleading denied click; a later presentation context flag can hide the link without expanding access.

[Review](C:/sepehr/traveli/traveli-web/docs/implementation/release-1-completion-review.md) and the ordered costed rulings in [completion ledger](C:/sepehr/traveli/traveli-web/docs/implementation/release-1-completion-ledger.md) and [preceding operations ledger](C:/sepehr/traveli/traveli-web/docs/implementation/order-operations-ledger.md) retain the decisions and declined review scopes.

## Owner data and launch boundary

The exact existing owner cluster was resumed without initialization or seeds. Additive migration12 was previously deployed after a verified cold backup and old-table fingerprints; the final preview checks use the existing account and create sign-in sessions, without adding business fixtures or resetting owner data. The normal physical-reservation expiry worker remains operational. Photo expiry is enforced under owner locks on review,read,paging,confirmation and settlement; it does not require a physical-stock worker.

Real imagery/rights/copy/prices, approved commercial/legal and support policies, real identity/email/payment/refund/storage/carrier adapters, hosting/domain/TLS/secrets, monitored workers, managed backup/PITR/recovery objectives and deployed load acceptance remain launch inputs. npm ci still reports8 high-severity dependency notices; compatible remediation remains a launch requirement. Development cold compilation is observed, not a production capacity certificate. Arbitrary privileged SQL writers and unchanged legacy webhook ingress were outside this continuation's review.

[Persian launch-input checklist](C:/sepehr/traveli/traveli-web/docs/runbooks/release-1-launch-inputs.fa.md) and [photo owner guide](C:/sepehr/traveli/traveli-web/docs/runbooks/photo-licenses-owner-guide.fa.md) describe the next operational inputs. Auction/exclusive ownership,mixed carts,supplier settlement,advanced AI and English beyond coming-soon remain outside the selected local Release1 scope. The local branch is retained; no external publish is part of this acceptance.
