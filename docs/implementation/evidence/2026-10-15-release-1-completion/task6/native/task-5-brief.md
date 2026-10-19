### Task 5: Unified account, profile and older purchase navigation
Create account dashboard/profile service/shared account navigation; modify public navigation to account entry and account orders page with owner-filtered20-row keyset page API. Preserve old PhysicalCheckoutRepository.list API. Add photo receipts/licenses paging, bounded cursor codec and fresh subscription summary. Do not invent auto-renewal/cancellation/commercial policy.
- [ ] RED for profile guest/ownership/deletion, invalid cursor, equal timestamps/multiple pages and another owner's records; implement owner lock, safe profile update and scoped pagination GREEN.
- [ ] Browser account dashboard→membership→physical/photo history→license/download→privacy with keyboard/mobile and current nav. Verify metadata stays private and old first-user routes still work.
- [ ] Focused native/UI/browser,allunits,type/lint; commit.

