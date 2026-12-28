# Contributing to Birthday Bloom

🌐 **Official Documentation**: [Contributor Guide](https://naborajs.me/projects/birthday-bloom/docs/contributing) | [Video Tutorials](https://naborajs.me/projects/birthday-bloom/docs/video-tutorials) | [Pull Request Policy](https://naborajs.me/projects/birthday-bloom/docs/pull-request-policy) | [Code of Conduct](https://naborajs.me/projects/birthday-bloom/docs/code-of-conduct)

Thank you for contributing to **Birthday Bloom**. Whether you're fixing a bug, adding tests, improving accessibility, tuning 3D/canvas performance, or tightening documentation — your help makes the project better for everyone.

### 🎬 Video Guides for Contributors

#### 1. Official Contributing Guide (Overview)
<p align="center">
  <a href="https://youtu.be/V4XZRRvcxgk" target="_blank">
    <img src="https://img.youtube.com/vi/V4XZRRvcxgk/maxresdefault.jpg"
         alt="Birthday Bloom - Official Contributing Guide"
         width="900">
  </a>
</p>

<p align="center">
  <strong>🤝 Watch the Official Contributing Guide</strong><br>
  Learn how to contribute to <strong>Birthday Bloom</strong>, whether you're a first-time open-source contributor or an experienced developer. Covers GitHub Issues, forking, branching, commits, Pull Requests, code review, and best practices.
</p>

#### 2. Detailed Step-by-Step Contributor Guide (Explainer)
<p align="center">
  <a href="https://youtu.be/a9-ndTkD8IE" target="_blank">
    <img src="https://img.youtube.com/vi/a9-ndTkD8IE/maxresdefault.jpg"
         alt="How to Contribute to Birthday Bloom"
         width="900">
  </a>
</p>

<p align="center">
  <strong>📚 Watch the Complete Contributor Guide</strong><br>
  A complete walkthrough from finding an issue and setting up locally to opening a clean, review-ready Pull Request.
</p>

---

> [!IMPORTANT]
> **Before writing code:** Read [`obsidian-docs/architecture.md`](../obsidian-docs/architecture.md) and [`obsidian-docs/styleguide.md`](../obsidian-docs/styleguide.md) to match repository conventions and guardrails.

---

## Table of Contents

- [Project Philosophy](#project-philosophy)
- [Development Setup](#development-setup)
- [Finding Work & Assignment Rules](#finding-work--assignment-rules)
- [Making Changes](#making-changes)
- [Commit & Branch Guidelines](#commit--branch-guidelines)
- [AI-Assisted Contributions](#ai-assisted-contributions)
- [Pull Request & Automated Review Flow](#pull-request--automated-review-flow)
- [Testing & Quality Guardrails](#testing--quality-guardrails)
- [Documentation Standards](#documentation-standards)
- [Ways to Contribute Beyond Code](#ways-to-contribute-beyond-code)
- [First-Time Contributors](#first-time-contributors)

---

## Project Philosophy

### 1. Environment First
Birthday Bloom is env-driven and URL-driven (56 active `VITE_*` variables in `.env.example`). Before hardcoding a value, ask: *should this be configurable?*

**Good:**
```env
VITE_BIRTHDAY_NAME=Priya
```

**Avoid:**
```ts
const name = "Priya";
```

#### Adding a New Environment Variable
1. **`.env.example`**: Add the `VITE_*` variable with clear comments, type, and safe default.
2. **`src/features/core/store/useBirthdayStore.ts`**: Add the property to `BirthdayConfig`, parse it with safe fallbacks (`parseEnvString`, `parseEnvBoolean`, `parseEnvNumber`, or `parseEnvList`), and expose it in the store config.
3. **Component Consumption**: Read only the slice you need via `useBirthdayStore(state => state.config.<prop>)` (or `useShallow` for multiple fields).
4. **Tests**: Add assertions in `src/test/` verifying fallback and hydration behavior.
5. **Docs**: Document the variable in [`ENV_GUIDE.md`](../ENV_GUIDE.md), [`obsidian-docs/ENV_GUIDE.md`](../obsidian-docs/ENV_GUIDE.md), and `README.md` if user-facing.

### 2. Build for Everyone
Features must work across all relationship types (`partner`, `friend`, `sibling`, `parent`, `grandparent`, etc.) and all supported languages (`en`, `hi`, `bn`, `fr`). Avoid recipient-specific hardcoding and preserve emoji and Indic conjunct grapheme safety using shared grapheme helpers instead of raw string splitting. See [`obsidian-docs/Template-System-Deep-Dive.md`](../obsidian-docs/Template-System-Deep-Dive.md).

### 3. Extend Existing Systems
Before adding a new helper or component, check if an existing utility, hook, or config already covers it. Prefer extending existing code over duplicating logic.

### 4. Respect the Architecture
The repo uses a three-layer architecture: **data** (Zustand store + env/URL parsing), **design** (CSS variable injection + Tailwind), and **execution** (scene state machine). Keep module dependencies strictly acyclic (DAG), keeping pure helpers in `src/utils/` or leaf modules.

---

## Development Setup

**Prerequisites:** **Node.js `^20.19.0` or `>=22.12.0`** (Vite 8 engine requirement; [`.nvmrc`](../.nvmrc) specifies major `20`) and `npm`.

```bash
# Fork on GitHub, then clone your fork
git clone https://github.com/<your-username>/birthday-bloom.git
cd birthday-bloom

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Start dev server (http://localhost:5000)
npm run dev
```

### Verification Commands

```bash
npm run build         # production build (outputs dist/)
npm run typecheck     # app, node, and strict core TypeScript checks
npm run lint          # ESLint check
npm test              # Vitest suite (57 test files)
npm run test:coverage # Vitest coverage report
npm run test:e2e      # Playwright smoke test against dist/
npm run verify        # runs typecheck + lint + build + test
```

The dev server runs on **`http://localhost:5000`** by default.

---

## Finding Work & Assignment Rules

- **Good first issues:** [Browse `good first issue`](https://github.com/naborajs/birthday-bloom/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)
- **Help wanted:** [Browse `help wanted`](https://github.com/naborajs/birthday-bloom/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22)
- **Report a bug:** [`bug_report` template](https://github.com/naborajs/birthday-bloom/issues/new?template=bug_report.yml)
- **Request a feature:** [`feature_request` template](https://github.com/naborajs/birthday-bloom/issues/new?template=feature_request.yml)
- **Improve docs:** [`docs_improvement` template](https://github.com/naborajs/birthday-bloom/issues/new?template=docs_improvement.yml)

### Assignment & Waitlist Rules
1. Comment **`/assign`** (or a short claim like *"can I take this"*) on the issue before opening a PR. Our bot assigns you automatically.
   *(Regular opinions, bug context, or questions do **not** trigger assignment.)*
2. You may hold up to **3** open assigned issues without an open PR at a time (maintainers exempt), and up to **5** open PRs.
3. **48h check-in / 72h auto-unassign:** Idle assignments receive a reminder at **48 hours** and reopen at **72 hours** if there is no comment or linked PR. Comment `/unassign` anytime if you need to step away.
4. **FIFO Waitlist & Duplicate PR Priority:** If an issue is already assigned and has **no** open PR yet, commenting to claim adds you to the FIFO waitlist (if the assignee already has an open linked PR, the bot links that PR instead of waitlisting). When two PRs fix the same bug, the contributor who claimed it via `/assign` first gets priority. When an issue is reassigned, the bot hands it to the next eligible person in line.
5. **Multi-part / umbrella issues:** If your PR fixes only one part of a larger issue, link it with **`Part of #<number>`** (not `Closes #<number>`) so the remaining items stay open.

---

## Making Changes

### Coding Standards
See [`obsidian-docs/styleguide.md`](../obsidian-docs/styleguide.md) for full details. Key rules:
- **Components:** PascalCase, one component per file.
- **Hooks:** `use` prefix, camelCase.
- **Env variables:** `VITE_UPPER_SNAKE_CASE` only (never expose private secrets in `VITE_*`).
- **Types:** Prefer `interface` for object shapes; avoid `@ts-ignore` and unchecked assertions.
- **Styling:** Use Tailwind utility classes and theme CSS variables; avoid inline styles where utilities fit.
- **Cleanup:** Always clean up timers, `requestAnimationFrame` IDs, event listeners, and Three.js resources on unmount.
- **SVG IDs:** Use React's `useId()` instead of hardcoded static SVG `id`s inside reusable components.
- **Reduced motion:** Respect both `prefers-reduced-motion` and the in-app `config.reducedMotion` setting.
- **Assets:** Never commit local filesystem paths, broken placeholder URLs, `.env` files (other than `.env.example`), `dist/`, or `node_modules/`.

### What to Check Before Submitting
- [ ] `npm run verify` passes (0 errors).
- [ ] App tested locally at `http://localhost:5000` with zero unexpected console errors.
- [ ] For UI changes: tested on both desktop and mobile viewports (e.g., `390×844` portrait and `844×390` landscape).
- [ ] For UI/template changes: tested across multiple relationship types (`partner`, `friend`, `sibling` at minimum).
- [ ] Production CSS bundle remains **strictly under `100 KiB`** (`challenger_perf_lifecycle.test.ts`).
- [ ] Docs updated if behavior, env variables, or contributor rules changed.

---

## Commit & Branch Guidelines

### Branch Naming
```text
feat/add-emoji-trail-system
fix/mobile-fireworks-cleanup
docs/improve-env-guide
refactor/simplify-store-parsing
perf/optimize-particle-render
test/add-i18n-regression-cases
```

### Conventional Commits
Use [Conventional Commits](https://www.conventionalcommits.org/) for your **PR title** and commit messages. Our triage bot (`pr-triage.js`) uses the PR title prefix to automatically apply type labels:

```text
<type>(<scope>): <short imperative summary>
```

Common types: `feat`, `fix`, `docs`, `perf`, `refactor`, `test`, `style`, `chore`, `ci`. Keep the first line under 72 characters.

Examples:
```text
feat(audio): add floating sound toggle with persistent mute state
fix(core): keep YYYY-MM-DD birthdays on the right local day
docs(env): document optional preview telemetry variables
test(i18n): cover literal $ patterns in interpolate()
```

---

## AI-Assisted Contributions

Using AI coding assistants (Cursor, Copilot, Claude, etc.) is completely fine — **what matters is that you understand and own your PR**:

- **Review your own diff** before pushing and confirm the change actually solves the issue without unrelated churn.
- **Run the app and checks yourself** — never paste fabricated test counts, unverified claims, or fake screenshots.
- **Do not paste AI-generated code reviews or CodeRabbit summaries** into your PR description or comments. CodeRabbit runs automatically on the PR.
- **Respond like a human** to review feedback. Ignoring maintainer comments or opening new PRs while leaving requested changes unaddressed slows everyone down.
- **Keep the PR template intact** — concise, honest answers beat long generated essays every time.

---

## Pull Request & Automated Review Flow

Pull requests are **never merged automatically** and always require maintainer review and approval. For full label rules, branch protection, and triage details, see [`PULL_REQUEST_POLICY.md`](./PULL_REQUEST_POLICY.md) and [`docs/automation/README.md`](./docs/automation/README.md).

### What Happens After You Open a PR
1. **Vercel Preview:** A live preview link is posted automatically so both you and the maintainer can test the exact PR build.
2. **CodeRabbit (`chill` mode):** Provides an automated first-pass review for real bugs, mobile/cleanup issues, and guardrail violations. Reply directly or push fixes — please don't treat it as a replacement for your own verification.
3. **Triage Bot (`labeler.yml` + `pr-triage.js`):** Applies `pr-level:*`, type, area, and contributor labels, checks **PR template completion**, **linked issue (`Closes #N` / `Part of #N`)**, and **UI screenshots**, and runs `Spam Guard` / `File Guard`.
4. **Fork CI Approval (`Quality Checks`):** For **first-time contributors**, GitHub automatically pauses `Quality Checks` until a maintainer clicks **Approve and run**. This is normal — no action is needed from you (Vercel preview and CodeRabbit still run right away).
5. **Re-review Sync:** Pushing new commits after `Changes requested` automatically flips the PR back to `status:needs-review` and pings `@naborajs`.
6. **Follow-up Timing:**
   - PRs waiting on **contributor** updates, draft completion, CI fixes, or conflict resolution receive a check-in at **3 days**, a final warning at **7 days**, and auto-close at **14 days** (reopening any linked issue referenced with a closing keyword like `Closes #N`; non-closing `Part of #N` references stay assigned until the separate 48h/72h inactivity sweep).
   - PRs waiting on **maintainer** review or merge are **never** auto-closed (the bot pings `@naborajs` at 3d / 7d).

### Checklist for a Smooth Review
1. **Keep PRs focused** — one logical change per PR (open early as a draft if you want feedback).
2. **Use `.github/pull_request_template.md`** — fill in every relevant section concisely.
3. **Link the issue** (`Closes #<number>` or `Part of #<number>`).
4. **Attach visual evidence** (desktop + mobile before/after screenshots or a short video) for UI or animation changes.
5. **Respond promptly** to review comments and resolve merge conflicts by rebasing/merging `main`.

---

## Testing & Quality Guardrails

- **Test suite:** `npm test` runs Vitest (**57 test files**). Use `npm run test:coverage` for coverage and `npm run test:e2e` for the Playwright smoke check against `dist/`.
- **Locked tests & budgets:** Never weaken, skip, or delete existing assertions or loosen bundle limits (including the **`< 100 KiB` production CSS budget** in `src/test/challenger_perf_lifecycle.test.ts`) to make a failing check pass.
- **Lockfile pairing:** Only modify `package-lock.json` when `package.json` changes in the same PR (`File Guard` enforces this).
- **Protected paths:** Never commit `.env` or `.env.*` (except `.env.example`), `node_modules/`, or `dist/`.

---

## Documentation Standards

When your change affects:
- **User-facing behavior or setup** → update [`README.md`](../README.md) or [`obsidian-docs/faq.md`](../obsidian-docs/faq.md).
- **Environment variables** → update `.env.example`, [`ENV_GUIDE.md`](../ENV_GUIDE.md), and [`obsidian-docs/ENV_GUIDE.md`](../obsidian-docs/ENV_GUIDE.md).
- **Architecture or module layout** → update [`obsidian-docs/architecture.md`](../obsidian-docs/architecture.md).
- **Components, animations, or URL params** → update the matching guide in `obsidian-docs/`.
- **Contribution workflow or automation** → update `CONTRIBUTING.md`, `.github/CONTRIBUTING.md`, `.github/PULL_REQUEST_POLICY.md`, and `.github/docs/automation/README.md` together.

---

## Ways to Contribute Beyond Code

- **Documentation** — fix stale references, clarify guides, add reproducible examples.
- **Issue triage** — reproduce bugs cleanly and add focused diagnostic notes.
- **Design & UX feedback** — spot layout, clipping, or mobile responsiveness issues.
- **Accessibility audits** — keyboard navigation, focus states, ARIA labels, contrast, reduced motion.
- **Performance profiling** — spot unnecessary re-renders, leaks, or heavy particle overdraw.
- **Translations** — polish `en`, `hi`, `bn`, and `fr` strings while keeping grapheme handling safe.

---

## First-Time Contributors

1. Pick an unassigned [`good first issue`](https://github.com/naborajs/birthday-bloom/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) and comment `/assign`.
2. Skim [`obsidian-docs/architecture.md`](../obsidian-docs/architecture.md) and run the app locally at `http://localhost:5000`.
3. Make the smallest clean change that solves the issue and add/update a test when behavior changes.
4. Run `npm run verify`, fill out the PR template honestly, and open your PR (draft is totally welcome!).
5. Ask questions anytime on the issue or PR thread — happy to help you land your first merge.

---

> *"Build features that scale across templates, relationships, and future versions — not just your own use case."*

— Naboraj Sarkar, Maintainer
