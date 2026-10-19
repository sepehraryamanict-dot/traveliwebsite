### Task 4: Publish, buy and receive a photo license in Persian
Create Admin /fa/admin/photos{/[id]} and /fa/admin/photo-orders{/[id]} pages/actions; public /fa/gallery/[id], update gallery page; owned /fa/account/photos/[id] and /fa/account/licenses. Add small photo forms/status components with bounded retained state and client readiness. Runtime selection fails closed in production. No original URL/key in any public page/JSON/log.
- [ ] Action/page RED for guests, forged price/owner, stale publication/quote, pending versus verified payment/refund, production simulation guard; implement GREEN.
- [ ] Browser tests/e2e/photo-licenses.spec.ts uses only disposable fixtures: Admin publishes private sample, member purchases, paid license appears/download works, other owner/VIP-only original denied, refund-before-download revokes once. Verify retained conflict input and mobile keyboard/no overflow/screenshots. No raised timeouts/skip.
- [ ] Run focused UI/native/browser,allunits,type/lint; owner backup/migration12/client generation with all prior table fingerprints preserved, no seed; smoke private/public routes; commit.

