# GitHub synchronization implementation plan

**Goal:** Preserve local work and prepare a reviewed, reproducible update to the canonical repository.
**Authority:** Owner request dated 2026-11-21 authorizes a separate branch, commits, push and PR. Merge, force push, deletion and deployment require separate approval.
**Architecture:** Preserve the existing A/B -> C stacked history and add the active worktree update above C. Keep the initial checkout untouched and archive both states privately.

- [x] Inventory both worktrees, instructions, remote branches and existing PRs.
- [x] Copy all tracked and nonignored working files from both worktrees and verify an all-refs Git bundle before changes.
- [x] Compare initial changes to active worktree; retain the newer active implementation and preserve older variants in the backup.
- [x] Configure origin, fetch and verify ancestry; use local credential manager without exposing credentials.
- [x] Create a separate branch in the existing isolated active worktree.
- [x] Review secret candidates, generated files, dependency lockfile and large assets; improve ignore rules, README and environment template.
- [x] Run clean install, generated client, lint, type checking, unit/integration/restore/browser tests and production build in a disposable source snapshot.
- [x] Review the final diff and staged paths; record exact results and limitations.
- [ ] Commit logical groups, push the new branch, open a PR targeting package C, and verify remote commit and PR metadata.

Constraints: preserve owner database and existing preview; do not upgrade dependencies or change application behavior solely for cleanup. Do not include output/, logs, .local/, dependencies or real environment files. Keep existing PRs unchanged. The owner already authorized execution, so proceed within that scope.
