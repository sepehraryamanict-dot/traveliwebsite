# Inventory/cart single final review — 2026-10-14

One fresh read-only reviewer inspected base9b342ad through the inventory/cart implementation and pending acceptance tests against the design/plan review focus. Its first turn was interrupted by an account usage limit after reporting a concrete Important finding; the same reviewer resumed the same bounded pass and completed it, without additional reviewers or file/database changes.

Important/P1: StockForm preserved uncontrolled quantity/reason but rebound expectedVersion to refreshed server props. Saving another product could refresh this product's version underneath retained dirty fields, bypassing a stale conflict. CartQuantityForm has the same retained-field baseline risk if an additive write occurs between a sibling save and its server re-render. This is an acceptance defect, not optional hardening. A browser regression inserts a successful sibling save between a concurrent update and stale submission. Disposition: RED reproduction and one fix pass in progress; final gate will record the actual outcome.

No additional blocking findings were identified in the scoped pass. The reviewer examined first-stock serialization, additive cart ownership, fresh actor validation, approved pricing/publication eligibility, withdrawal/removal behavior, subtotal-only display and user-lock coordination with account deletion/export. Static review did not run or certify tests.

Future checkout reservation and stronger Journey/Experience transaction guarantees were declined as explicitly outside this slice. They remain responsibilities of the future immutable-order/reservation engine, not claims of this cart implementation.
