<!--
  Thanks for contributing to Birthday Bloom! 🌸

  Quick reminders before submitting:
  - Read .github/CONTRIBUTING.md for setup, /assign priority, and AI-assisted PR guidelines.
  - Keep descriptions concise and accurate — don't paste AI-generated code reviews or CodeRabbit summaries.
  - CodeRabbit reviews and Vercel previews run automatically on non-draft PRs.
  - First-time contributors: GitHub pauses `Quality Checks` until a maintainer clicks "Approve and run" — that's normal.
-->

## 📝 Pull Request Summary

<!-- 1–3 concise sentences explaining what changed and why. -->

---

## 🔍 PR Information

| Question | Answer |
| :--- | :--- |
| **Type of Change** | `[ ] Bug Fix` \| `[ ] Feature` \| `[ ] Refactor` \| `[ ] Docs` \| `[ ] Performance` \| `[ ] Test` \| `[ ] CI / Chore` \| `[ ] Style` |
| **Target Branch** | `[ ] main` |
| **Related Issue(s)** | <!-- Use `Closes #<number>` when fully fixed, or `Part of #<number>` for umbrella/multi-part issues. --> |
| **Requires Env Changes?** | `[ ] Yes` / `[ ] No` *(If yes, update `.env.example` and `ENV_GUIDE.md`)* |
| **Breaking Change?** | `[ ] Yes` / `[ ] No` *(If yes, describe migration steps below)* |

---

## 📖 Changes Made

<!-- Briefly explain the approach and list the key files changed. -->

* `path/to/file.tsx`: <!-- What changed and why -->

---

## 🎨 Visual Evidence *(required for UI / layout / animation changes)*

<!-- Skip if this PR does not change UI/UX or animations. Attach before/after screenshots (or a short GIF/MP4 for animations). -->

| View | Before | After |
| :--- | :---: | :---: |
| **Desktop** | <!-- image/link --> | <!-- image/link --> |
| **Mobile (`390×844`)** | <!-- image/link --> | <!-- image/link --> |

---

## 🧪 Verification

### How to Test
1. `npm run dev` (opens `http://localhost:5000`)
2. <!-- Short steps to reproduce / verify your change -->
3. <!-- Expected result -->

### Environment
* **OS / Browser:** <!-- e.g., Windows 11 / Chrome 131 -->
* **Node Version:** <!-- Node ^20.19.0 or >=22.12.0 -->

### Local Checks
- [ ] `npm run verify` passed (`typecheck`, `lint`, `build`, `test` — without weakening/skipping existing tests)
- [ ] CSS bundle remains `< 100 KiB` (enforced by `challenger_perf_lifecycle.test.ts`)
- [ ] Checked mobile & desktop responsiveness + console warnings *(if UI/animation changed)*
- [ ] *(Optional)* `npm run test:coverage` / `npm run test:e2e` run when relevant

---

## ⚠️ Breaking Changes / Docs

- [ ] No breaking changes *(or explained below)*
- [ ] Docs updated where relevant (`README.md`, `ENV_GUIDE.md`, `obsidian-docs/`) — or N/A

---

## ✅ Contributor Checklist

- [ ] I followed [`.github/CONTRIBUTING.md`](https://github.com/naborajs/birthday-bloom/blob/main/.github/CONTRIBUTING.md) and [`obsidian-docs/styleguide.md`](https://github.com/naborajs/birthday-bloom/blob/main/obsidian-docs/styleguide.md).
- [ ] My PR title uses Conventional Commits (e.g., `fix(core): ...`, `feat(ui): ...`).
- [ ] I reviewed my own diff, tested the change, and removed unused imports/debug logs.
- [ ] If I used AI tools, I verified the output myself and did **not** paste generated self-reviews or CodeRabbit summaries.
- [ ] No secrets, `.env` files, or unrequested lockfile changes are included, and there are no merge conflicts with `main`.

---

## 🛡️ Maintainer Checklist *(Admin Use Only)*

- [ ] Formal review approved & all review threads resolved
- [ ] `Quality Checks`, `File Guard`, `Spam Guard`, CodeRabbit, and Vercel preview checked
- [ ] No regressions in security, accessibility, or `< 100 KiB` CSS budget
- [ ] Merged manually by maintainer
