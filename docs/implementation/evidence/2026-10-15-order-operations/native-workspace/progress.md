# SDD ledger - plan: docs/superpowers/plans/2026-10-15-order-operations.md
Base086dc7e. Native inline, first Task1.
Ruling: Continue the owner-selected Native approach without repeating design approval - original instruction says begin coding and only ask missing unconfigurable business facts - cost if wrong: revise written spec and reversible local commits.
Ruling: Use existing checkout on a new local branch with independent test installation - preserves preview and selected workflow - cost if wrong: preview can observe unfinished source until acceptance.
Ruling: Local full refunds before shipment are a replaceable development policy; post-shipment returns and partial refunds remain unavailable - no approved commercial return rules exist - cost if wrong: replace policy/extend return workflow before external sales, never silently restock shipped goods.
Preflight: Task1 command/provider/policy interfaces feed Task2 transactions; Task2 projections feed Task3 private UI and privacy/restore. Existing physical financial records remain separate; no shared interface conflict found.
Task 1: complete (commits fec540c..44c7a70, tests: node node_modules/vitest/vitest.mjs run →              at least ~5.01s faster with isolate: false — reuses workers across files instead of one per file)
Task 2: complete (commits 44c7a70..c87d2a0, tests: node .local/check-operations-task2.mjs → PASS Task2 generate/typecheck/lint,187 units,16 native,restore1 and 288 matching source/test inputs)
Task 3: complete (commits c87d2a0..c1db070, tests: node .local/check-operations-task3.mjs → PASS Task3 typecheck/lint,194 units,2 browser journeys, runtime guards, preserved owner migration and 299 matching source/test inputs)
Task 4: complete (commits c1db070..c8e6e23, tests: node .local/check-operations-task4.mjs → PASS Task4 fresh13-stage clean gate, exact source, all browser specs, restore, mobile inspection and preserved owner deployment)
