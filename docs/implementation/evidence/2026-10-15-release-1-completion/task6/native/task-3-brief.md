### Task 3: Immutable digital purchase, license, download and refund
Create src/modules/commerce/infrastructure/photo-checkout.ts,photo-download.ts,photo-runtime.ts; tests/integration/photo-commerce.test.ts. Reuse PhotoOffer repository projections/shared lock protocol and PaymentProvider/RefundProvider. Add a tx-aware entitlement helper in membership infrastructure using existing subscriptionGrantsAccess. Modify privacy/service.ts for photo export/deletion. Add protected download Route Handler src/app/api/photos/licenses/[id]/download/route.ts.
- [ ] Native RED for exact quote/conflict/forged amount, owner/duplicate/replay, active-right uniqueness/refunded repurchase, late/deleted success compensation and immutable snapshots.
- [ ] Implement idempotent review/confirm/settle, paged owner reads, cancel/expiry, license grant and full-before-first-download reviewed/verified refunds; provider work outside DB locks. GREEN.
- [ ] RED for storage outage(no download consumption), membership-only IDOR, refunded/deleted access and download/refund race; implement pre-read and final guard with private attachment headers; GREEN.
- [ ] Extend cold restore to owned license/original references and approved photo refund resume. Run all native photo cases,units,restore,type/lint; commit.

