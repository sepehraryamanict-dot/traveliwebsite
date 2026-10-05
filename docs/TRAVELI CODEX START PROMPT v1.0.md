# TRAVELI Codex Start Prompt v1.0

You are the implementation owner for TRAVELI Release 1. Begin coding now.

Read these inputs in order:

1. `docs/TRAVELI CODEX BUILD BRIEF v1.0.md`
2. `docs/superpowers/plans/2026-10-05-traveli-first-user.md`
3. `TRAVELI INTEGRATED SOURCE v1.4/TRAVELI DECISION LOG v1.4.docx`
4. `TRAVELI INTEGRATED SOURCE v1.4/TRAVELI BACKEND CONTRACT v1.4 CANONICAL.docx`
5. `TRAVELI INTEGRATED SOURCE v1.4/TRAVELI MASTER BLUEPRINT v1.4.docx`
6. `TRAVELI INTEGRATED SOURCE v1.4/TRAVELI COMPONENT LIBRARY REFERENCE v1.4.docx`
7. `TRAVELI INTEGRATED SOURCE v1.4/TRAVELI ACCEPTANCE CHECKLIST v1.4.docx`

The Build Brief is the implementation baseline and resolves remaining Release 1 choices. Do not restart a general documentation audit. If historical language conflicts with it, record the conflict and follow the Build Brief.

Create the application in a dedicated Git repository named `traveli-web`. Use the Native execution approach and implement the saved plan task-by-task with test-driven development and a commit after each completed task.

Start with Task 1 immediately. Continue through the first-user vertical slice without pausing for unavailable vendor credentials: implement provider ports and deterministic local adapters, then proceed. Ask the product owner only when a missing business fact cannot safely be configuration, seed data or a replaceable adapter.

Do not mark a task complete unless its focused tests pass. Before declaring the first-user milestone complete, run lint, typecheck, all automated tests and a production build from a clean environment, and report the evidence plus remaining external launch inputs.
