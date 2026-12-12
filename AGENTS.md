<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


# Owner-approved local website target

The official local TRAVELI website is http://127.0.0.1:3000/fa.
Its active source directory is:
C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website

Before editing homepage code, verify the listener on port 3000 and its Next.js process source directory. Make changes in that active source directory and verify the result in the browser on port 3000.
For this machine's established preview and database, follow the active source directory's docs/runbooks/start-local.fa.md. Reuse its existing service and database. A separate seeded dev:local database or a fallback port such as 3001 is a different environment and requires an explicit user request.
If startup fails because port 3000 is occupied, inspect the existing process and reuse the official instance. Do not silently switch ports.

Project display name: traveli website. The owner-approved path above is currently a Windows directory junction to the existing checkout. Codex file watchers hold the physical souvenir-shop directory open, so its physical rename is pending a Codex restart. Both paths access the same files; use traveli website for all new commands and links.

The official database was recovered and promoted on 2026-11-24. Its persistent data directory is C:/sepehr/traveli/traveli-web/.local/traveli-website-runtime/data, PostgreSQL port 53987. Use scripts/start-local.ps1 to start the official server and scripts/backup-local.ps1 for a clean-shutdown backup. The former Temp database is preserved incident evidence and must not be restarted for the official site.
