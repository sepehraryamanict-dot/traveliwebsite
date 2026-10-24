-- Supports the public storefront's deterministic newest-first listing.
-- Index-only schema change: no product/order/review data is rewritten.
CREATE INDEX "Product_storefront_publishedAt_id_idx"
ON "Product" (storefront, "publishedAt" DESC, id);
