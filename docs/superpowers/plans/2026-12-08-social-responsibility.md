# Social Responsibility Page Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this approved plan task-by-task.

**Goal:** Build the approved vertical social-responsibility page and connect homepage and navigation.
**Architecture:** Server-rendered page and scoped CSS module, approved homepage image assets, a small client participation chooser using the public configured contact email. No activity, sponsor, donation or report records are fabricated.
**Tech Stack:** Existing Next.js App Router, React, CSS modules, Phosphor icons, Vitest, Playwright.
**Spec:** Owner-approved design in this chat, 2026-12-08: hero, commitments, four missions, upcoming programs, club, sponsorship, transparency, real stories, FAQ, participation; menu entry after Contact in Traveli World.

## Constraints and rulings
- Work in the owner-approved active checkout, reuse port 3000 and persistent database; preserve unrelated working changes.
- Reuse images 1–6 in public/images/home/fanclub. Exclude rejected walking/portrait images. Sponsorship gets a complete typographic layout until a new approved image exists.
- All copy/buttons remain HTML. Independent page scrolls vertically; homepage retains horizontal pinned behavior.
- Participation prepares a draft via configured public email or directs to official contact when unavailable. No backend registration, automatic messages, payment collection, invented dates or fake reports.
- No commits or publication requested.

## Review focus
- In-page navigation and six home CTAs resolve to real section anchors.
- Desktop/mobile menus place responsibility immediately after Contact.
- Missing email must give a working official-contact path, not a bogus submission.
- Empty program/report/history areas are honest usable empty states.
- Mobile widths, keyboard navigation, reduced motion and all images remain usable.

## Tasks
1. Add tests for complete page sections, fragment integrity, configured-contact fallback, home destinations and menu order; observe failures.
2. Implement page.tsx/page.module.css and participation.tsx with approved imagery, four alternating mission sections, complete program/club/sponsor/report/history/FAQ/join sections.
3. Connect menu and homepage CTA links; retain horizontal scroll and contact exit; update superseded dialog tests to assert navigation.
4. Run focused unit tests, full suite, typecheck, browser functional checks and desktop/mobile visual review; fix observed issues and summarize.

## Progress
- Planning complete; implementation authorized by owner in chat.

## Completion
- All four implementation tasks complete.
- 20 focused unit tests passed; tsc --noEmit passed.
- Six browser checks passed, including the corrected final FAQ locator.
- Full-suite pre-existing findings recorded by test name in docs/implementation/social-responsibility-2026-12-08.md.
- Owner-approved active preview remains running at port 3000; no commit or external publication performed.
