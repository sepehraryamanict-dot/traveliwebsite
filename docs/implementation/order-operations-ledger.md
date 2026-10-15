# SDD ledger - plan: docs/superpowers/plans/2026-10-15-order-operations.md
Base086dc7e. Native inline, first Task1.
Ruling: Continue the owner-selected Native approach without repeating design approval - original instruction says begin coding and only ask missing unconfigurable business facts - cost if wrong: revise written spec and reversible local commits.
Ruling: Use existing checkout on a new local branch with independent test installation - preserves preview and selected workflow - cost if wrong: preview can observe unfinished source until acceptance.
Ruling: Local full refunds before shipment are a replaceable development policy; post-shipment returns and partial refunds remain unavailable - no approved commercial return rules exist - cost if wrong: replace policy/extend return workflow before external sales, never silently restock shipped goods.
Preflight: Task1 command/provider/policy interfaces feed Task2 transactions; Task2 projections feed Task3 private UI and privacy/restore. Existing physical financial records remain separate; no shared interface conflict found.

Task 1: complete - missing operations/local-refund modules RED; four focused tests GREEN. Independent typecheck/lint0 and all187 units/54 files passed. TS2556 in the tuple-spread test corrected with explicit tuple members; no runtime policy change.

Task2 supplemental RED: shipment left onHand/committed at1 instead of0; rejected refund request replay reopened without version. Add transactional shipment consumption with FULFILLED item state and require rejected-refund version CAS. Cold restore RED observed11 migrations versus previous10.
Ruling: Shipment consumes onHand and committed together, with FULFILLED item evidence - keeps stock counters aligned with goods dispatched without changing financial snapshots - cost if wrong: revise stock movement semantics and reconcile recorded shipment allocations before external sales.

Task 2: complete - missing operations repository RED, initial native4 GREEN; additional shipment consumption/rejected-request CAS tests RED2 then native5 plus physical11 GREEN16. Independent generate/typecheck/lint0,all187 units,restore1 GREEN after migration-count RED11vs10. Restored operation/refund/event fingerprints and append-only evidence match; approved refund resumes and releases committed units after restore. Owner database has NOT been migrated yet; no owner fixtures/seeds. Automatic approval review timed out once on a local read/helper command; scoped retry succeeded, no safety rejection or permission request was needed.
