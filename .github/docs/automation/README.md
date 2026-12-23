# Birthday Bloom Automation Ecosystem

This repository uses a lightweight, low-noise GitHub Actions setup configured via `.github/automation.config.json`.

## 1. Central Configuration (`.github/automation.config.json`)

- **Exemptions**: Bots and maintainer roles that bypass PR count/file checks and milestone celebrations.
- **Issues**: Stale threshold (`staleDays`) and `exemptLabels` that are never marked stale (`good first issue`, `help wanted`, `first-time-contributor`, `status: in-progress`, `status: blocked`, `security`).
- **Assignments**: `warnAfterHours` (48h) and `unassignAfterHours` (72h) for idle assigned issues.
- **PRs**: Open PR limit, reminder timing, forbidden paths (`.env` excluding `.env.example`), lockfile pairing, type/area mappings, and complexity thresholds.
- **Labels**: Canonical label definitions and obsolete labels to delete.

## 2. Live Workflows

### `ci.yml`
- **Triggers**: `push` and `pull_request` on `main`.
- **Checks**: `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, and `npm run test`.
- **Permissions**: `contents: read`.

### `labeler.yml` + `.github/scripts/pr-triage.js`
- **Triggers**: `workflow_run` on `CI` (`requested`, `completed`) and `workflow_dispatch` (with `pr_number`).
- **Why `workflow_run`?**: Safely handles PRs from external forks with zero `pull_request_target` policy failures and never checks out untrusted fork code.
- **Behavior**: Applies size/type/area/contributor/status labels (without removing manual maintainer labels), publishes `Spam Guard` / `File Guard` check runs, checks PR template compliance & UI screenshot presence, and maintains one compact updating PR comment.

### `issue-assignment.yml`
- **Triggers**: `issue_comment` (`created`).
- **Behavior**: Handles `/assign` (plus natural requests like "can I take this") and `/unassign` on open issues. Ignores bots, closed issues, PRs, quotes, and fenced code blocks. Adds/removes `status: in-progress` and posts short, direct responses.

### `repo-health.yml`
- **Triggers**: Daily schedule (`0 2 * * *` UTC), `pull_request` (`closed`), and `workflow_dispatch`.
- **Behavior**:
  - Celebrates first-time and milestone PR merges (skips bots; idempotent).
  - Marks genuinely inactive unassigned, non-exempt issues as `status:stale`.
  - Sends gentle reminders on non-draft, non-bot PRs with paginated comment checks.
  - Tracks per-assignee inactivity accurately (ignores bot comments/updates and skips assignees with an open linked PR), warns at 48h, and unassigns at 72h.

### `sync-labels.yml`
- **Triggers**: `push` to `.github/automation.config.json` or `.github/workflows/sync-labels.yml`, and `workflow_dispatch`.
- **Behavior**: Keeps repository labels aligned with `.github/automation.config.json`.
