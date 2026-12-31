---
tags: [github, automation, ci, workflows, infrastructure, dependabot]
aliases: [GitHub Automation, CI/CD, Actions, Repository Workflows]
---

# GitHub Automation & CI/CD Architecture

[[DOCUMENTATION_INDEX|Back to Home]]


🌐 **Canonical Web Documentation**: [GitHub Actions & CI/CD Pipelines](https://naborajs.me/projects/birthday-bloom/docs/github-automation)

Birthday Bloom features a robust GitHub automation and continuous integration setup managed within the `.github/` directory.

---

## 1. Core CI/CD Workflows

### `ci.yml` — Continuous Integration Pipeline
Triggers on pushes to `main` and pull requests that target it. Newer runs on the same ref cancel superseded ones. It has two jobs, both on Node 20:
- **Quality Checks**: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test`, then `npm run test:coverage` with the results in the job summary.
- **E2E Smoke**: Builds the app and runs the Playwright smoke test (`npm run test:e2e`) in Chromium. The Playwright report is uploaded if it fails.

### `labeler.yml` — Pull Request Triage & Labeler
Runs `.github/scripts/pr-triage.js` when a pull request's CI run is requested or completes, or manually for a given PR number:
- Applies complexity, type, area, contributor and status labels using `.github/automation.config.json`.
- Runs the spam guard and the forbidden-file and lockfile checks.
- Posts or updates a single PR dashboard comment.

`.github/labeler.yml` is a reference copy of the path rules in `.github/automation.config.json`.

### `pr-review-sync.yml` — PR Review Label Sync
Runs when a review is submitted or dismissed, or manually for a given PR number. It updates the `status:` labels (needs review, changes requested, approved, ready to merge) from maintainers' latest reviews and ignores bot reviews.

### `issue-assignment.yml` — Issue Assignment & Waitlist
Handles issue comments such as `/assign`, `/unassign` or "can I take this", and manages the waitlist for issues that are already assigned.

### `repo-health.yml` — Repository Health
Runs daily, when a pull request is closed, or manually. Time limits are set in `.github/automation.config.json`:
- Marks inactive issues as stale, except assigned issues and those with an exempt label.
- Reminds contributors about inactive pull requests, closes them if there is still no activity, and pings the maintainer about pull requests waiting on review.
- Checks in on idle assignments, unassigns them after the limit, and offers the issue to the next person on the waitlist.
- Posts milestone comments when a contributor's pull request is merged.

### `sync-labels.yml` — Label Sync
Creates and updates repository labels from `.github/automation.config.json` and deletes obsolete ones. Runs when that file or the workflow changes on `main`, or manually.

### `.coderabbit.yaml` — CodeRabbit Reviews
Configures automatic CodeRabbit reviews on non-draft pull requests. Some paths are excluded, including `obsidian-docs/`, images and `package-lock.json`.

---

## 2. Dependabot Configuration & Major Update Safety Guards

Automated dependency updates are managed via `.github/dependabot.yml`:

### Grouped Update Schedules
- **`radix-ui`**: Groups `@radix-ui/*` primitives.
- **`linting-testing`**: Groups `eslint*`, `@eslint/*`, `typescript-eslint`, `globals`, `@testing-library/*`, `vitest*`.
- **`build-tools`**: Groups `vite*`, `@vitejs/*`, `typescript`, `postcss`, `autoprefixer`, `tailwindcss`.
- **`actions`**: Groups all GitHub Action runners monthly.

### Semver-Major Safety Ignores
To prevent noisy, breaking automated PRs from failing CI pipelines, semver-major updates are explicitly ignored for packages requiring manual architectural migration:
- `@eslint/*` (major bump 10 requires ESLint core 10 ecosystem)
- `tailwindcss` (major bump 4 is a complete rewrite without `tailwind.config.ts`)
- `typescript` (major bump 7 requires `typescript-eslint` 9+ compatibility)
- `jsdom` (major bump 30 requires Node 20.18+/22.12+ test runner changes)

---

## 3. Issue Templates & Triage Standards

Standardized YAML issue forms ensure all community submissions contain necessary debug logs and reproduction steps:
- `bug_report.yml`: Bug reports with browser version, OS, and console errors.
- `feature_request.yml`: New 3D effects, soundscapes, or localization proposals.
- `customization_issue.yml`: Assistance with environment variable configuration or URL parameters.
- `deployment_issue.yml`: Assistance with Vercel, Netlify, Docker, or Cloudflare hosting.

---
#obsidian #documentation #birthday-bloom #vault #github #ci-cd #automation

---

## 🔍 Scope Boundaries

### What is Present:
- Automated CI Workflow Architecture (TypeScript checking, ESLint, 400+ Vitest tests), Automated Release Packaging.

### What is NOT Present:
- Manual step-by-step Netlify dashboard setup (see [[deployment#Netlify-Guide|Deployment]]), Storyline emotional arc theory (see [[Emotional-Psychology-and-UX#Pacing-and-Tension-Theory|Emotional Psychology]]).

---

## 🏛️ v3.5 Untangled Architecture & Leaf Topology
As part of the v3.5 architectural untangling, this module participates in a strict Directed Acyclic Graph (DAG):
- **Core Domain Normalizers**: `src/features/core/store/relationshipUtils.ts` standardizes relationship archetypes and gender inputs without coupling to state stores.
- **Acyclic Locale Resolution**: `src/i18n/languageUtils.ts` acts as an isolated leaf module for canonical locale code resolution (`en`, `bn`, `hi`, `fr`), breaking circular dependency cycles.
- **Inverted Date & Security Dependency**: `src/utils/dateUtils.ts` houses the foundational `parseRawBirthdayDate` and `formatDateByPattern` utilities, while `password.ts` consumes date formatting cleanly.
- **O(1) Template Catalog**: `src/features/core/store/SuperPersonalizedLogic.ts` executes multilingual letter generation via declarative catalog lookups.
- **Verified Integrity**: 470/470 automated tests passing across 24 test suites with 0 bundle budget violations.
