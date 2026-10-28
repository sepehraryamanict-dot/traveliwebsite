# TRAVELI contact header — v0.1.0

Subsequent owner-approved navigation update: current home-left order is Gallery → Contact → Membership; Gallery is now a tier disclosure instead of a direct link. See `2026-10-19-tour-gallery-header-v0.1.0.md`. The approval/evidence below records the earlier Contact delivery and is retained as history.

Owner approved the home-left order Gallery → Membership → Contact and supplied Telegram, Instagram and telephone on 2026-10-19. YouTube and email destinations remain unspecified; unavailable buttons are deliberately not fake links.

## Delivered scope

- Home left Contact disclosure and mobile equivalent, unique panel IDs, existing outside-click/route/blur dismissal and Escape focus restoration.
- Both sides use shared desktop font size, family, weight, line height, padding, minimum height and item gap. Triggers remain unframed; glass treatment stays on dropdown panels. Existing independent store identities remain unchanged.
- Initial Telegram: `https://t.me/eli_traveli`; Instagram: `https://www.instagram.com/eli.traveli` (same supplied profile, tracking query omitted); telephone: `tel:+989360021011` (09360021011).
- YouTube/email unavailable until configured. Purchase support leads to `/fa/contact#purchase-support`, which contains a real telephone contact, not an invented booking/ticket service.
- Contact page displays actionable contact methods and support target; technical setting lines are removed from visible prose, metadata description and public search snippets.

## Editing from the dashboard now

Open `/fa/admin/pages`, then edit **ارتباط با تراولی**. If missing, create its draft on that same screen. Existing Admin/Super Admin authorization, optimistic versions, revisions, audit events and publication workflow remain in force.

Add or modify these individual lines in the page body alongside normal Persian prose:

```text
Instagram: https://www.instagram.com/eli.traveli
Telegram: https://t.me/eli_traveli
YouTube:
Email:
Phone: 09360021011
Support: /fa/contact#purchase-support
```

Save, then advance through Internal Review → Approved → Published. Changing only the draft must not change public header links. Both the home locale layout and fixed Persian layout consume the published snapshot; publishing/archiving invalidates both trees.

- Empty value explicitly disables that channel.
- Omitted line uses the initial owner-supplied destination. Archiving the page removes its overrides and restores these defaults; to disable a default channel, publish an empty value instead.
- Keys are case-insensitive; repeat keys fail closed. Bad URLs/phones/emails are not clickable, with warnings in the saved-draft editor help.
- Social links require HTTPS and their platform hosts. URL credentials and non-default ports are denied. Email is entered without `mailto:`; Iranian mobile phone with `09` or `+98`. Support accepts HTTPS or the Contact-page anchor.
- No new table, migration, package, secret or parallel settings subsystem was added. These public contact values are not private settings. No existing owner page was overwritten or auto-published.

Implementation tradeoff: links reuse explicit CMS body lines instead of new dedicated database fields/forms. Shared fixed-Persian layout is dynamic to avoid freezing the header at build time; one request-scoped cached published Contact read is added. Sustained-load performance is unmeasured. A page/database read failure or unavailable publication uses initial owner-provided defaults, never a draft.

## Verification and limits

TDD observed failures for absent disclosure, unsafe/configured destinations, public prose settings leakage, missing home layout injection, layout invalidation, and search snippet settings leakage. Unit tests cover parsing and published/draft isolation. A disposable-DB integration case verifies real Contact create/publication/draft/stale-write/audit/archive behavior and plain search snippets. Evidence totals and final commands are recorded below after completion.

Authored browser assertions cover 390/1320/1321/1440 widths, unique visible controls, Contact disclosure, disabled YouTube, matching desktop computed typography/spacing and Escape focus. They were **not executed**: earlier browser access policy remains respected. HTTP and static markup are not visual acceptance.

Independent read-only reviewer found no actionable issue in the scoped header/management changes; follow-up search projection review recorded below. No merge, push, deployment, owner-data migration or production-readiness certification is implied. Preexisting unfinished ratings/discovery work and the earlier stabilization queue remain open.

Follow-up reviewer also found no actionable issue in the search projection and real-DB Contact lifecycle test. Full regression subsequently caught an inherited taxonomy test racing with other tests' product archive operations. Its preservation assertion now uses two owned published fixtures rather than a shared global product snapshot (STAB-20261019-04); no application data-mutation bug was inferred from that failure.

## Change log

Final executable evidence (2026-10-19):

- `npm test -- --reporter=dot`: 110 files / 397 tests passed, exit 0.
- `npm run test:integration`: 27 files / 108 tests passed after the fixture isolation correction, exit 0. The earlier 107-pass/1-fail full run and its exact taxonomy test failure are disclosed above, not omitted.
- `npm run build`: exit 0, synthetic build-only environment following `verify-clean.mjs`; compilation, TypeScript and page generation passed. No real credentials persisted.
- `npm run lint`: exit 0. Typecheck was also run separately; build's TypeScript check passed. `git diff --check`: exit 0, existing CRLF notices only.
- Final HTTP GET `/fa`, `/fa/contact`, `/fa/tours`, `/fa/search`: all 200. Home HTML contains the desktop Contact control, supplied Telegram/Instagram/telephone hrefs; Contact HTML contains the purchase-support anchor. Preview remains active on `http://127.0.0.1:3000/fa`.
- Independent review and its search follow-up: no actionable findings. Visual/E2E acceptance remains unverified, not inferred from these results.

- v0.1.0 / 2026-10-19: owner-approved contact header, shared sizing, CMS-managed public destinations, safe parsing and support links implemented. Prior unrelated edits preserved.
