# Preview TRAVELI in Chrome

Version 1.2.0 — 2026-10-22. Local operational evidence, not a production deployment.

The persistent owner preview is http://127.0.0.1:3000/fa on this Windows computer. Port3001 belongs to disposable acceptance tests and normally has no listener after their completion.

1. Open Chrome on the same computer and enter http://127.0.0.1:3000/fa.
2. Maximize the window. Press Ctrl+0 for100% zoom; F11 toggles fullscreen.
3. Keep the in-app browser open too if useful. Both browsers reach the same app/database; each browser has separate login cookies.
4. Refresh to see updates. Ctrl+Shift+R refreshes cached resources. Current pages include /fa/news, /fa/jeweli, /fa/travel-shop, /fa/search, /fa/journeys, /fa/experiences and /fa/admin (requires Admin/Super Admin). Narrative management is /fa/admin/narratives; approved real stories must be published there before appearing in public collections.
5. If the preview is unavailable, inspect port3000 and `.local/preview-20261022.stdout.log` / `.local/preview-20261022.stderr.log`. The verified CURRENT cluster is `C:/Users/weedo/AppData/Local/Temp/traveli-test-db/run-eOjp4Z`, database `traveli_test`, port53987, bound to127.0.0.1. The earlier helper for run-R1TdaW/55567 is historical and MUST NOT be used to resume this preview. Never run `dev:local` or `scripts/start-preview.ps1` merely to restart: they can create another seeded cluster. Do not initialize, migrate, reseed or delete owner data for browser troubleshooting.
6. For a stopped PostgreSQL, use the existing native18.4 `pg_ctl.exe`, the exact data directory above and options `-p 53987 -h 127.0.0.1`. Refuse if PG_VERSION is missing or another cluster owns the port; do not delete postmaster.pid blindly. Write restart logs OUTSIDE the database data directory (for example in this worktree's `.local/`) to avoid Windows sharing-violation delays during crash recovery. Wait for the server to accept connections; a listener alone does not establish database readiness.
7. Before starting Next, load the known local-only DATABASE_URL and AUTH_SECRET through the authorized local environment, never print them, then run `node scripts/verify-preview-preservation.mjs verify .local/preview-preservation-privacy-20261020.json C:/Users/weedo/AppData/Local/Temp/traveli-test-db/run-eOjp4Z`. It checks hashes rather than exposing customer rows. That manifest is the pre-interaction baseline: after the owner legitimately changes data, a mismatch is NOT permission to restore, delete or overwrite those changes; investigate instead.
8. Start the existing Next binary with `dev --hostname 127.0.0.1 --port 3000` in this worktree, using the SAME database; APP_URL is http://127.0.0.1:3000 and PAYMENT_PROVIDER is local. Use a hidden background process on Windows with separate stdout/stderr files. Do not embed credentials in a committed launcher. Validate GET `/fa`, `/fa/travel-shop`, `/fa/souvenirs`, `/fa/stays`, `/fa/tours`; all returned200 on2026-10-21. Session/login and visual verification are separate checks.

Read-only listener check in PowerShell:

```powershell
Get-NetTCPConnection -LocalPort 3000,3001 -State Listen -ErrorAction SilentlyContinue
```

Use the exact127.0.0.1 origin shown above for this configured local preview. These local processes are a development preview; external hosting/domain/provider inputs are tracked in local-and-release.md.

## Change Log

- 1.2.0 / 2026-10-22: Same cluster restarted, tested additive service-review migration applied under prior owner authorization;64tables/222 existing rows preserved before/after and after HTTP smoke. Next dev on3000; home/catalog/stays/tours/experiences and existing tour detail200; service account/admin redirect anonymous requests to login. Current same-day manifest is `.local/preview-preservation-service-20261022.json`. No published stay/experience exists locally; their valid detail flows passed disposable integration tests, not preview visual checks. No seed/reset or production change.

- 1.1.0 / 2026-10-21: Replaced obsolete restart target with verified current cluster; added data-preservation gate, external-log guidance, same-database Next restart and five-route smoke evidence. No product data or schema changed.
