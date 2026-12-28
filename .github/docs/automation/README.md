# Birthday Bloom Automation Ecosystem

This repository uses **Vercel** (preview deploys), **CodeRabbit** (`chill` AI first-pass reviews via `.coderabbit.yaml`), and a lightweight **GitHub Actions** suite configured via `.github/automation.config.json`.

## 1. Central Configuration (`.github/automation.config.json`)

- **Exemptions**: Bots (`dependabot[bot]`, `renovate[bot]`, `github-actions[bot]`, `coderabbitai[bot]`, `vercel[bot]`) and maintainer roles (`admin`, `maintain`, `write`) that bypass PR/assignment caps and milestone celebrations.
- **Issues**: Stale threshold (`staleDays`), `maxOpenWithoutPR` (`3`), and `exemptLabels` that are never marked stale (`good first issue`, `help wanted`, `first-time-contributor`, `status: in-progress`, `status: blocked`, `security`).
- **Assignments**: `warnAfterHours` (48h) and `unassignAfterHours` (72h) for idle assigned issues.
- **PRs**: Open PR limit (`maxOpen: 5`), contributor follow-up schedule (`reminderDays: 3`, `warnDays: 7`, `closeStaleDays: 14`), maintainer review pings (`maintainerPingDays: 3`, `maintainerRepingDays: 7`), forbidden paths (`.env` excluding `.env.example`), lockfile pairing, type/area mappings, and complexity thresholds.
- **Labels**: Canonical label definitions and obsolete labels to delete.

## 2. CodeRabbit (`.coderabbit.yaml`)

- **Profile**: `chill` — balanced, beginner-friendly reviews targeting non-draft PRs against `main`.
- **Path instructions**: Enforces the `< 100 KiB` CSS bundle budget, mobile overflow/cleanup checks, env-first customization rules, grapheme safety, workflow security, and locked test thresholds.
- **Chat**: `@coderabbitai` auto-reply enabled.

## 3. Live Workflows

### `ci.yml`
- **Triggers**: `push` and `pull_request` on `main`.
- **Checks**: `Quality Checks` (`npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test`, `npm run test:coverage`) and `E2E Smoke` (Playwright Chromium against `dist/`).
- **Permissions**: `contents: read`.

### `labeler.yml` + `.github/scripts/pr-triage.js`
- **Triggers**: `workflow_run` on `CI` (`requested`, `completed`) and `workflow_dispatch` (with `pr_number`).
- **Why `workflow_run`?**: Safely handles PRs from external forks with zero `pull_request_target` policy failures and never checks out untrusted fork code.
- **Behavior**:
  - Applies size/type/area/contributor/status labels (without removing manual maintainer labels).
  - Flips `status:changes-requested` back to `status:needs-review` when a contributor pushes new commits after maintainer feedback and pings `@naborajs` once per commit SHA.
  - Keeps `status:ready-to-merge` synced when CI completes on approved PRs.
  - Checks linked issues (`Closes #N` / `Part of #N`): flags closing links assigned to someone else and adds `status: in-progress` if unassigned.
  - Publishes `Spam Guard` / `File Guard` check runs, checks PR template compliance & UI screenshot presence, and maintains one compact updating PR comment.

### `pr-review-sync.yml`
- **Triggers**: `pull_request_review` (`submitted`, `dismissed`) and `workflow_dispatch`.
- **Behavior**: Ignores bot reviews and non-maintainers. Syncs `status:changes-requested`, `status:approved`, `status:ready-to-merge` (when `Quality Checks` pass and there are no conflicts), and `status:needs-review` automatically when maintainers submit or dismiss formal reviews.

### `issue-assignment.yml` + `.github/scripts/assignment-utils.cjs`
- **Triggers**: `issue_comment` (`created`).
- **Behavior**:
  - Classifies intent (explicit `/assign`/`/unassign` and implicit claims like *"can I take this"* or *"submitting a PR shortly"*) while staying **silent** on opinions, suggestions, extra bug context, questions, quotes, code spans, and maintainer comments.
  - On already-assigned issues: links any open assignee PR directly (no duplicate PR), or shows exact remaining time until the 72h inactivity deadline and adds the commenter to a **real FIFO waitlist** (`<!-- waitlist-entry:<user> -->`).
  - Automatically hands off the issue to the next eligible waitlisted contributor (respecting `maxOpenWithoutPR: 3`) when an assignee uses `/unassign`, times out at 72h, or loses an inactive PR at 14d.

### `repo-health.yml`
- **Triggers**: Daily schedule (`0 2 * * *` UTC), `pull_request` (`closed`), and `workflow_dispatch`.
- **Behavior**:
  - Celebrates first-time and milestone PR merges (skips bots; idempotent).
  - Marks genuinely inactive unassigned, non-exempt issues as `status:stale`.
  - Measures true human PR activity (comments, reviews, commits — ignoring bot comments/label edits).
  - Pings `@naborajs` (never closes) when a PR is waiting on maintainer review or merge (3d, repeating every 7d).
  - Follows up on contributor-blocked or draft PRs at **3d** (check-in), **7d** (final warning), and **14d** (auto-closes PR and unassigns/reopens linked issues for the community, guarded so no PR closes without a prior 7d warning).
  - Tracks per-assignee inactivity accurately (ignores bot comments/updates and skips assignees with an open linked PR), warns at 48h, and unassigns at 72h.

### `sync-labels.yml`
- **Triggers**: `push` to `.github/automation.config.json` or `.github/workflows/sync-labels.yml`, and `workflow_dispatch`.
- **Behavior**: Keeps repository labels aligned with `.github/automation.config.json`.
