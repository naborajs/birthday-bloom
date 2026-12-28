# Pull Request and Merge Policy

🌐 **Canonical Web Documentation**: [Pull Request Policy & Quality Gates](https://naborajs.me/projects/birthday-bloom/docs/pull-request-policy) | [Contributor Guide](https://naborajs.me/projects/birthday-bloom/docs/contributing)

This document defines the quality gates, review workflow, assignment priority rules, and automation powering pull requests targeting `main` in **Birthday Bloom**.

---

## 1. Strict Merge Requirements

To keep `main` stable and maintainable:
- **No Automatic Merging**: Pull requests are never auto-merged by bots.
- **Maintainer Approval**: Every PR requires formal review and approval from a repository maintainer/owner (`@naborajs`).
- **Pre-Submission Verification**: Authors must run:
  ```bash
  npm run verify
  ```
  *(Runs `typecheck`, `lint`, `build`, and `test` in order.)*
- **Locked Guardrails**: Existing tests, assertions, and the **`< 100 KiB` production CSS bundle budget** must not be weakened or bypassed.
- **Issue Assignment Priority**: Contributors who claim an issue via `/assign` first get priority when two PRs solve the exact same bug. For multi-part/umbrella issues, use `Part of #<number>` instead of `Closes #<number>` so remaining work stays open.
- **PR Ownership (Including AI-Assisted PRs)**: AI tools are allowed, but the contributor owns the PR — they must review the diff, verify the change locally, avoid pasting AI self-reviews/CodeRabbit summaries, follow `.github/pull_request_template.md`, and respond directly to review feedback.
- **Dependabot Group Merging**: Dependabot PRs are batched by update group (`minor-and-patch`, `github-actions`, etc.) and require maintainer review plus green checks before merging.
- **Semver-Major Protection**: Major version upgrades (e.g. `@eslint/*`, `tailwindcss@4`, `typescript@6`) must be tested in branch isolation and reviewed for breaking changes.
- **Codeowner Review**: Core directories (`.github/`, `src/`, `docs/`, config files, `vercel.json`) require review by the owner listed in [`.github/CODEOWNERS`](./CODEOWNERS).
- **CI Status Checks**: `Quality Checks`, `E2E Smoke`, CodeRabbit review, and Vercel preview checks must be healthy before merging (`File Guard` and `Spam Guard` also run for non-exempt contributors; bots/maintainers are exempt). For first-time fork contributors, CI jobs pause in `action_required` until a maintainer clicks **Approve and run** (public repo runs are free).

---

## 2. GitHub Branch Protection Setup (Required Admin Actions)

Configure the following rule for `main` under **Settings → Code and automation → Branches**:

1. **Require a pull request before merging**
   - Enable **Require approvals** (minimum `1`).
   - Enable **Require review from Code Owners**.
   - Enable **Dismiss stale pull request approvals when new commits are pushed**.
2. **Require status checks to pass before merging**
   - Enable **Require branches to be up to date before merging**.
   - Require `Quality Checks` (from `.github/workflows/ci.yml`).
3. **Require conversation resolution before merging**.
4. **Keep "Allow auto-merge" disabled**.
5. **Save changes**.

---

## 3. Pull Request Automation System

Birthday Bloom runs **Vercel** (automatic preview deployments), **CodeRabbit** (`chill` mode via `.coderabbit.yaml`), and a configuration-driven **GitHub Actions** suite (`.github/automation.config.json`). See [`.github/docs/automation/README.md`](./docs/automation/README.md) for full workflow architecture.

```mermaid
graph TD
    Event[GitHub Webhook Event] -->|Trigger| Workflow[PR Automation Workflow]
    Config[automation.config.json] -->|Load rules| Script[pr-triage.js]
    Workflow -->|Execute| Script
    Script -->|Fetch PR, files, CI, reviews| GHAPI[GitHub REST API]
    Script -->|Sync labels & guard checks| GHAPI
    Script -->|Update PR dashboard comment| GHAPI
```

### Automation Rules & Taxonomy

1. **Complexity Levels (`pr-level:*`)** *(computed from `additions + deletions` and files changed)*:
   - **`pr-level:trivial`**: `≤ 10` lines, `1` file.
   - **`pr-level:beginner`**: `≤ 50` lines, `≤ 3` files.
   - **`pr-level:intermediate`**: `≤ 300` lines, `≤ 10` files.
   - **`pr-level:advanced`**: `≤ 800` lines, `≤ 25` files.
   - **`pr-level:major`**: `> 800` lines or `> 25` files *(triggers a large-PR warning)*.

2. **Change Type Labels** *(inferred from Conventional Commit PR title prefix first, then path heuristics)*:
   `bug` (`fix`), `enhancement` (`feat`), `documentation` (`docs`), `refactor`, `chore`, `test`, `ci-cd` (`ci`, `build`), `style`, `performance` (`perf`).

3. **Affected Area Labels**:
   `area:frontend`, `area:core`, `area: 3d-webgl`, `area: animations`, `customization`, `documentation`, `ci-cd`, `test`.

4. **Real-Time Status Labels (`status:*`)**:
   - **`status:draft`**: Draft / work in progress.
   - **`status:needs-review`**: Ready for maintainer review (automatically re-applied when new commits arrive after `status:changes-requested`).
   - **`status:changes-requested`**: Waiting on author updates after formal maintainer review.
   - **`status:approved`**: Approved by maintainer; awaiting checks or mergeability.
   - **`status:ready-to-merge`**: Approved, `Quality Checks` passing, and conflict-free.
   - **`status:merge-conflict`**: Conflicts with `main` must be resolved.
   - **`status:ci-failing`**: `Quality Checks` failed.

5. **Contributor Context**:
   Applies **`first-time-contributor`** (no prior merged PRs) or **`returning-contributor`** (prior merged PRs).

6. **Dashboard, Reviews & Follow-Up Lifecycle**:
   - **Single updating comment:** Reports diff metrics, CI status, template/linked-issue (`Closes #N` / `Part of #N`)/UI-screenshot checks, and conflict/size warnings.
   - **Guards:** `Spam Guard` (max `5` open PRs per non-exempt author) and `File Guard` (blocks forbidden paths like `.env` and lockfile edits without `package.json`).
   - **CodeRabbit (`chill` mode):** Runs automatically on non-draft PRs targeting `main` and release/feature branches configured in `.coderabbit.yaml`.
   - **Issue Assignments & Waitlist (`issue-assignment.yml`):** Max `3` open assigned issues without a PR; `48h` check-in, `72h` auto-unassign, and automatic FIFO waitlist handoff.
   - **PR Health (`repo-health.yml`):** Tracks true human activity — pings `@naborajs` at **3d** (repeating every **7d**) on maintainer-blocked PRs (never auto-closes), and follows up on contributor-blocked/draft PRs at **3d**, **7d** (final warning), and **14d** (auto-close + release linked issues using closing keywords like `Closes #N`; `Part of #N` references stay assigned until the separate 48h/72h inactivity sweep).
