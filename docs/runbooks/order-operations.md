# Order operations - local workflow

Admin entry: /fa/admin/orders; owner progress: /fa/account/orders/[id]. Admin/Super Admin checks run again in every repository transaction, in addition to page/action guards. Lists show the newest100 records and support exact business-number search for older receipts. Addresses appear only on guarded detail pages, never list rows or error logs.

Paid -> Processing -> Packed -> Shipped -> Delivered -> Completed. A reason is required for every move; shipment additionally requires a real carrier/method and tracking reference, and delivery requires explicit evidence. These are manually recorded facts, not a carrier booking or an automatic delivery notification. The original financial receipt remains PAID. Shipping atomically decreases onHand and committed, and marks item evidence FULFILLED; a repeated or stale move cannot consume units twice.

The development-full-before-shipment-v1 policy accepts full requests before shipment. Partial refunds and post-shipment returns are unavailable pending their own approved policy/workflow. REQUESTED and APPROVED stop dispatch, but neither means funds were returned. Rejection requires a reason and permits fulfillment; a new request after rejection requires the current refund version. Late verified payments marked REFUND_REQUIRED can be queued by an Admin, including after the owner's deletion.

Only a verified normalized refund result can mark SUCCEEDED and release pre-shipment committed items once. Amount/currency/original-provider reference come from the immutable server snapshot. The persisted refund ID is the provider's retry key. Calls and verification run outside database locks; a provider outage or lost response leaves APPROVED retryable with the same ID. Operators inspect pending approvals and retry through the same order, never create a replacement financial record or directly edit status.

Local execution requires PAYMENT_PROVIDER=local and a sufficiently long AUTH_SECRET, is disabled in production, and transfers no real money. Real sales remain gated on approved commercial/return rules and a real refund adapter with the same idempotency/verification contract. Never present the local result as a bank refund.

Operation events, refund financial snapshots and settled proofs are immutable. Deletion preserves financial evidence; owner export includes operational progress/refund evidence for that owner only. Audit records reference operational event/request IDs without copying shipping input. Legal retention and necessary processing of retained financial shipping records require approval before launch.

Migration11 adds PhysicalOrderOperation, PhysicalRefund and PhysicalOperationEvent, and adds FULFILLED to the item-state check. Do not edit the ten historical migrations. Before owner deployment, cold-backup the exact existing cluster and compare every preexisting table's count/hash after applying migrations without seeds/reset. Local restore proof does not certify managed backups, PITR, production capacity or deployed RPO/RTO.

Acceptance is in progress. Read docs/implementation/order-operations-ledger.md for completed gates; the new UI and the whole-slice clean gate must pass before this slice is called accepted.
