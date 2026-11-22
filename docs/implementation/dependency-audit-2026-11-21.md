# Dependency audit — 2026-11-21

Source: fresh npm ci and npm audit against the unchanged package-lock.json at the local synchronization branch (base fe41bbe; manifest and lockfile unchanged). Lockfile SHA-256: `ac8336629f6309e7430127d170ae2150a7296a6afb512ef1be72dbdec770142f`. The audit reports 14 affected packages: 1 critical, 6 high and 7 moderate. These are dependency alerts, not independently reproduced exploitation findings. No deployment was changed.

| Package | Installed copies | Report severity | Path / suggested remediation |
| --- | --- | --- | --- |
| @prisma/config | 6.19.3 | high | prisma; prisma 7.10.1 (major upgrade) |
| @typescript-eslint/eslint-plugin | 8.71.0 | moderate | typescript-eslint; fix reported available; replacement version and compatibility need verification |
| @typescript-eslint/parser | 8.71.0 | moderate | typescript-eslint; fix reported available; replacement version and compatibility need verification |
| @typescript-eslint/type-utils | 8.71.0 | moderate | @typescript-eslint/eslint-plugin; fix reported available; replacement version and compatibility need verification |
| @typescript-eslint/typescript-estree | 8.71.0 | moderate | @typescript-eslint/parser, @typescript-eslint/type-utils, @typescript-eslint/utils, typescript-eslint; fix reported available; replacement version and compatibility need verification |
| @typescript-eslint/utils | 8.71.0 | moderate | @typescript-eslint/eslint-plugin, @typescript-eslint/type-utils, typescript-eslint; fix reported available; replacement version and compatibility need verification |
| deepmerge-ts | 7.1.5 | high | @prisma/config; prisma 7.10.1 (major upgrade) |
| effect | 3.21.0 | high | @prisma/config; prisma 7.10.1 (major upgrade) |
| minimatch | 10.2.6, 3.1.5 | moderate | @eslint/config-array, @eslint/eslintrc, @typescript-eslint/typescript-estree, eslint, eslint-plugin-import, eslint-plugin-jsx-a11y, eslint-plugin-react; fix reported available; replacement version and compatibility need verification |
| next | 16.3.8 | critical | direct; fix reported available; replacement version and compatibility need verification |
| prisma | 6.19.3 | high | direct; prisma 7.10.1 (major upgrade) |
| typescript-eslint | 8.71.0 | moderate | eslint-config-next; fix reported available; replacement version and compatibility need verification |
| vite | 8.3.2 | high | transitive; fix reported available; replacement version and compatibility need verification |
| zod | 4.6.5 | high | direct; fix reported available; replacement version and compatibility need verification |

## Advisory records

- [DeepmergeTS has stack exhaustion when merging recursive object graphs](https://github.com/advisories/GHSA-ggr8-5vv4-36mx)
- [Effect: ReDoS in Schema.TemplateLiteral compiled regex](https://github.com/advisories/GHSA-7589-6fvf-x4pw)
- [minimatch has potential denial of service via globparts amplification](https://github.com/advisories/GHSA-g3hv-75wg-m249)
- [Next.js: Unauthenticated Remote Code Execution in Image Optimization API when SVG files are used](https://github.com/advisories/GHSA-2464-fhr4-w9xw)
- [Next.js: Denial of Service in App Router using Server Actions](https://github.com/advisories/GHSA-p3m5-59mp-jv5r)
- [Next.js: Unauthenticated Remote Code Execution in `use cache` functions returning typed arrays](https://github.com/advisories/GHSA-673q-mjm6-r5xr)
- [Next.js: Information disclosure across root params when a 'use cache' function is called through unstable_cache()](https://github.com/advisories/GHSA-mfr8-8qww-v76h)
- [Next.js: Cache leak across root param values in nested 'use cache' functions via delayed inner stream metadata](https://github.com/advisories/GHSA-vc7v-qv4w-wrv8)
- [Next.js: SVG rejection bypass in the image optimization](https://github.com/advisories/GHSA-7qx7-33qx-rqx2)
- [Next.js: HttpOnly cookie exposure through internal response header on Next.js Edge runtime routes](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2)
- [Next.js: Cross-client response injection and disclosure in self-hosted Next.js applications forwarding fetched responses](https://github.com/advisories/GHSA-pc58-hwjq-p385)
- [Next.js: Cross-user cache disclosure and poisoning in Next.js use cache with binary arguments](https://github.com/advisories/GHSA-rhh4-g77r-r9qj)
- [launch-editor: escapeCmdArgs() omits % escaping on Windows](https://github.com/advisories/GHSA-698v-4r3x-3vcv)
- [launch-editor: Editor CLI flag misinterpretation causing arbitrary command execution for some editors](https://github.com/advisories/GHSA-r825-w8mm-5pxw)
- [launch-editor: `fs.existsSync()` existence check can be bypassed on Windows](https://github.com/advisories/GHSA-587h-7wmj-h5pm)
- [Vite: Cross origin script execution through Vite custom middleware](https://github.com/advisories/GHSA-9jrq-w75r-8gcw)
- [Vite: Files outside `server.fs.allow` could be served when project paths match system paths on non-Windows machine](https://github.com/advisories/GHSA-rq7h-c2jc-7f22)
- [Vite: First 4 bytes of files outside of `server.fs` setting is exposed by `?vite-wasm-instance`](https://github.com/advisories/GHSA-vfpm-58rq-9qcg)
- [Zod can exhaust memory while validating oversized constrained collections](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)

## Release boundary

Do not treat this synchronization as security acceptance or production readiness. Next.js is a direct runtime dependency with critical alerts. Zod is also a direct runtime dependency with a high alert. Prisma tooling has transitive high alerts and the audit proposes a major Prisma 7 upgrade; that requires separate compatibility work and database/migration verification. Other alerts affect development tooling. Runtime reachability and each replacement must be assessed before resolution. No alert has been dismissed and no risk acceptance is implied.

The owner authorized preservation/synchronization, not a dependency upgrade. Versions remain unchanged so that existing work can be reviewed independently. Open this synchronization PR as a draft; resolve dependency alerts and complete release gates before marking it ready for merge/deployment.
