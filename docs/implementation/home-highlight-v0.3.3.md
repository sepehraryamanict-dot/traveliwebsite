# Homepage highlight and local preview — v0.3.3

2026-10-17. Affected: home.css, homepage regression tests, scripts/start-preview.ps1, this log.

Added light cheerful pink #ffd4e8 as a restrained emphasis color: editorial/store labels, icon badges, title underlines and hover accents. Approximately 10% is a design intent, not a measured pixel-area guarantee. White/cyan surfaces and primary cyan actions remain. Store pages unchanged.

Local diagnosis: no listener on port 3000 at initial inspection, and previous tool process session no longer existed. Exact original termination trigger was not recorded, so a code crash is not asserted. Earlier plain dev:local also failed to initialize embedded PostgreSQL in the long Unicode workspace path; the verified native ASCII-path binary override is used for this preview.

Started hidden standalone preview process (not an interactive terminal child) with separate stdout/stderr logs, disposable seeded database and loopback-only Next.js binding. Added repeatable Windows launcher: powershell -File scripts/start-preview.ps1. Launcher refuses a duplicate port instead of stopping an unrelated server. It does not install a service, auto-start at Windows login, or guarantee survival after reboot. Startup can take time to initialize the disposable database; check Ready in logs.

Verification: new regression test failed before CSS change; 268 tests pass after change, TypeScript and lint pass. Browser home loaded successfully with actual assets and no warning/error entries in checked tab. Pink highlights visually inspected; screenshot ../../outputs/home-pink-highlight-proof.jpg. No production data touched.
