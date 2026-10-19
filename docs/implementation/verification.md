# First-user acceptance evidence

Verified 2026-10-12, Asia/Tehran. Tasks 1–9 of `docs/2026-10-05-traveli-first-user.md` are complete for the local first-user milestone. Build Brief remains authoritative. No external deployment or merge is implied.

The final run used a fresh source snapshot at `C:/Users/weedo/AppData/Local/Temp/traveli-web-clean-lqJ2lu`, outside the author checkout. Node v24.19.0. Installed from package-lock with npm ci; no author node_modules or .next were reused. Source SHA-256: `b45c4689db4191771b8bb835a6e0c70f6f89fe42351cbe82d9ddaeb3324b3835`. Subsequent changes only record evidence/checklist completion. Full logs and machine-readable summary are retained in `evidence/2026-10-12/` beside this report.

| Gate | Result | Duration |
| --- | --- | --- |
| npm ci | exit 0 | 255s |
| Prisma generate | exit 0 | 12s |
| lint | exit 0 | 113s |
| Next typegen + strict typecheck | exit 0 | 32s |
| Unit tests | 40/40, 15 files | 16s |
| PostgreSQL integration | 11/11, 6 files | 51s |
| Browser suite (installed Edge) | 8/8 | 183s |
| Production build | exit 0 | 62s |

Integration and browser harnesses created isolated UTF-8 PostgreSQL clusters, applied all six migrations, ran actual seeds and stopped their database processes. CI contains equivalent Linux gates; the remote Linux workflow has not been executed here.

Browser proof covers admin lifecycle/preview/publication, registration and Public assignment, logout/login, locked media and forged-tier denial, local VIP upgrade with authenticated webhook replay, entitled delivery, locale/SEO, public CMS snapshots, consent withdrawal/private export/deletion and guest login redirection. PostgreSQL tests additionally prove stale revision protection, immutable audit/consent evidence, concurrent payment idempotency, expiry and financial integrity after pseudonymization, including a controlled deletion/payment interleaving.

One independent whole-branch review and its TDD fix pass are recorded in `final-review.md`. Three findings were reproduced and fixed. No reviewer-reported minor was deferred. Early clean attempts failed on a bounded cold seed timeout and nested workspace-root inference; both were corrected before the final successful run.

## Limits and external launch inputs

Local milestone acceptance does not certify real payments or external hosting. Production local simulation is disabled and readiness fails closed until real adapter/provisioning integration is complete. Launch inputs: vendor adapters and credentials (payment/email/private media/analytics), approved prices/benefits/cadence and tax/refund/invoice policy, legal consent/privacy/retention wording, commercial provisioning/first-admin process, domain/TLS/hosting/database, monitoring owners, measured backup restoration/load/CWV evidence. AI stays disabled.

npm audit reported eight high dependency findings; omit-dev reported three through Prisma CLI/config/deepmerge-ts retained in the peer dependency graph. No exhaustive vulnerability assessment or incompatible forced downgrade was performed. Resolve production packaging risk before public launch; audit evidence is retained. Artwork fidelity has not been compared with supporting reference artwork.

Run the demo with `npm run dev:local`; run all gates again with `npm run verify:clean`. See `docs/runbooks/local-and-release.md` for demo credentials, retention jobs, provider replacement, backup/restore and rollback.
