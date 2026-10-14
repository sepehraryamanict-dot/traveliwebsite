# Preview TRAVELI in Chrome

The persistent owner preview is http://127.0.0.1:3000/fa on this Windows computer. Port3001 belongs to disposable acceptance tests and normally has no listener after their completion.

1. Open Chrome on the same computer and enter http://127.0.0.1:3000/fa.
2. Maximize the window. Press Ctrl+0 for100% zoom; F11 toggles fullscreen.
3. Keep the in-app browser open too if useful. Both browsers reach the same app/database; each browser has separate login cookies.
4. Refresh to see updates. Ctrl+Shift+R refreshes cached resources. Current pages include /fa/news, /fa/jeweli, /fa/travel-shop, /fa/search, /fa/journeys, /fa/experiences and /fa/admin (requires Admin/Super Admin). Narrative management is /fa/admin/narratives; approved real stories must be published there before appearing in public collections.
5. If the preview is unavailable, inspect port3000 and .local/preview-persistent.log / preview-persistent-error.log. From the repository run `node .local/preview-runner.mjs` to resume the existing run-R1TdaW database on55567 and Next Webpack process. This machine-specific ignored helper refuses to initialize a missing cluster and skips duplicate listeners. Do not run dev:local merely to restart, because it creates another disposable seeded cluster. Do not migrate, reseed or delete owner data for browser troubleshooting.

Read-only listener check in PowerShell:

```powershell
Get-NetTCPConnection -LocalPort 3000,3001 -State Listen -ErrorAction SilentlyContinue
```

Use the exact127.0.0.1 origin shown above for this configured local preview. These local processes are a development preview; external hosting/domain/provider inputs are tracked in local-and-release.md.
