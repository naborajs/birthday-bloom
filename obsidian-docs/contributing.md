---
tags: [contributing, git, workflow, conventions, pr]
aliases: [contributing, contributor-guide]
---

# Contributor Guide & Workflow Standards

[[DOCUMENTATION_INDEX|Back to Index]] | [[styleguide|TypeScript & Code Standards]] | [[pull-request-policy|Pull Request Policy]] | [[code-of-conduct|Code of Conduct]] | [[test-infrastructure|Test Infrastructure]]

🌐 **Canonical Web Documentation**: [Contributor Guide & Workflow Standards](https://naborajs.me/projects/birthday-bloom/docs/contributing)

For the full GitHub-facing contributor guide (including walkthrough videos, waitlist rules, and AI-assisted PR guidelines), see [`.github/CONTRIBUTING.md`](../.github/CONTRIBUTING.md) and root [`CONTRIBUTING.md`](../CONTRIBUTING.md).

---

## 🌿 Branch Management Standards

Keep branch names descriptive and scoped to a single change:

- `feat/<feature-name>`: New celebration features, visual components, or engine enhancements (e.g., `feat/webgl-knife-lighting`).
- `fix/<bug-description>`: Bug fixes, patch corrections, or UI alignment repairs (e.g., `fix/audio-autoplay-ios`).
- `docs/<doc-update>`: Documentation expansions, typo corrections, or guide additions (e.g., `docs/update-env-matrix`).
- `perf/<optimization>`: Performance improvements, frame-rate boosting, or bundle reduction (e.g., `perf/raf-loop-consolidation`).
- `refactor/<scope>`: Code restructuring without behavior changes (e.g., `refactor/color-utils-isolation`).
- `test/<test-scope>`: New test suites, regression tests, or mocking improvements (e.g., `test/indic-grapheme-tests`).

---

## 📝 Conventional Commit Specifications

Use [Conventional Commits](https://www.conventionalcommits.org/) for your **PR title** and commit messages. Our PR triage bot (`pr-triage.js`) uses the PR title prefix to automatically apply type labels:

```text
<type>(<scope>): <short description>

[optional body explaining rationale and context]

[optional footer(s), e.g., Closes #123 or Part of #123]
```

### Supported Types:
- `feat`: A new feature for users or developers.
- `fix`: A bug fix.
- `docs`: Documentation-only changes.
- `style`: Formatting/style changes that do not affect code logic.
- `refactor`: Code changes that neither fix a bug nor add a feature.
- `perf`: Performance or bundle-size improvements.
- `test`: Adding or updating tests.
- `chore` / `ci`: Maintenance, dependencies, build, or workflow updates.

### Examples:
- `feat(audio): add floating sound toggle with persistent mute state`
- `fix(core): keep YYYY-MM-DD birthdays on the right local day`
- `docs(i18n): clarify Shirorekha ligature protections for Hindi and Bengali`

---

## ✅ Local Setup & Verification Checklist

Requires **Node.js 20+** (see `.nvmrc`). Dev server runs on **`http://localhost:5000`**.

```bash
# On a fresh clone, build first so dist/ bundle tests pass
npm run build

# Run the unified verification gate (typecheck + lint + test + build)
npm run verify
```

Individual scripts: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

### Self-Review Checklist:
- [ ] Typecheck, lint, build, and all **35 test files / 660+ Vitest tests** pass without weakening existing assertions.
- [ ] Production CSS bundle stays strictly **under `100 KiB`** (`challenger_perf_lifecycle.test.ts`).
- [ ] No `@ts-ignore`, unused imports, debug logs, or unvalidated type assertions.
- [ ] Linked the issue (`Closes #N` when fully resolved, **`Part of #N`** for umbrella/multi-part issues) and filled out `.github/pull_request_template.md`.
- [ ] Tested on both desktop and mobile viewports (with screenshots for UI/animation changes).
- [ ] AI-assisted PRs were personally reviewed and verified — no pasted AI self-reviews or CodeRabbit summaries.
- [ ] Updated relevant docs (`README.md`, `ENV_GUIDE.md`, `obsidian-docs/`) if behavior or parameters changed.

---

## 🔍 Scope Boundaries

### What is Present:
- Branch naming, Conventional Commits, and PR linking (`Closes #N` vs `Part of #N`).
- Local pre-PR verification commands and fresh-clone build-first guidance.
- Automated `/assign` + 48h/72h + FIFO waitlist rules and CodeRabbit/Vercel review flow.
- Self-review and AI-assisted PR ownership checklist.

### What is NOT Present:
- Low-level WebGL vertex buffer calculations (see [[Birthday-Components#3D-WebGL-Canvas-and-Component-Hierarchy|Birthday Components]]).
- Pre-built `.env.local` snippets for specific relationships (see [[env-configs#Ready-to-Use-Env-Snippets|Pre-built Persona Configurations]]).

---

## 🏛️ Architectural Guardrails (DAG Leaf Topology)
Birthday Bloom maintains a strict Directed Acyclic Graph (DAG) across core modules:
- **Core Domain Normalizers**: `src/features/core/store/relationshipUtils.ts` standardizes relationship archetypes and gender inputs without coupling to state stores.
- **Acyclic Locale Resolution**: `src/i18n/languageUtils.ts` acts as an isolated leaf module for canonical locale code resolution (`en`, `bn`, `hi`, `fr`), breaking circular dependency cycles.
- **Inverted Date & Security Dependency**: `src/utils/dateUtils.ts` houses `parseRawBirthdayDate` and `formatDateByPattern`, while `password.ts` consumes date formatting cleanly.
- **O(1) Template Catalog**: `src/features/core/store/SuperPersonalizedLogic.ts` executes multilingual letter generation via declarative catalog lookups.
- **Active Config & Tests**: **56 active `VITE_*` variables** in `.env.example` and **35 test files / 660+ automated tests** with a locked **`< 100 KiB`** CSS bundle budget.
