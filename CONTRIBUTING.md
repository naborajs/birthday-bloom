# Contributing to Birthday Bloom 🌸

Welcome! Whether you're making your first open-source PR, tuning a 3D WebGL scene, improving accessibility, or tightening docs, we're glad you're here.

👉 **[Full Contributing Guide](.github/CONTRIBUTING.md)** | **[PR Policy](.github/PULL_REQUEST_POLICY.md)** | **[Code of Conduct](.github/CODE_OF_CONDUCT.md)** | 🌐 **[Web Docs Portal](https://naborajs.me/projects/birthday-bloom/docs/contributing)**

---

## 🚀 Quick Start (10 Minutes)

1. **Pick an issue:** Browse open [`good first issue`](https://github.com/naborajs/birthday-bloom/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) or [`help wanted`](https://github.com/naborajs/birthday-bloom/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22) issues.
2. **Claim it first:** Comment `/assign` (or *"can I take this"*). Our bot assigns you automatically and tracks a FIFO waitlist if someone else is already assigned.
   - Hold up to **3** open assigned issues without a PR at once.
   - Activity check-in at **48h**; idle assignments reopen at **72h**.
   - Avoid opening duplicate PRs on an assigned issue (unless it's a separate part of a multi-part issue — check the thread first).
3. **Set up locally** *(requires Node 20+, see [`.nvmrc`](.nvmrc))*:
   ```bash
   git clone https://github.com/naborajs/birthday-bloom.git
   cd birthday-bloom
   npm install
   cp .env.example .env.local
   npm run dev   # http://localhost:5000
   ```
4. **Follow project standards:** See [`obsidian-docs/styleguide.md`](obsidian-docs/styleguide.md) and [`obsidian-docs/architecture.md`](obsidian-docs/architecture.md).
5. **Verify before opening a PR:**
   ```bash
   npm run build && npm run verify
   ```
   > **Fresh-clone tip:** `npm run verify` runs `typecheck`, `lint`, `test`, and `build` in that order. On a fresh clone, run `npm run build` first so the production-bundle tests in `src/test/challenger_perf_lifecycle.test.ts` can read `dist/`.
6. **Open a Pull Request:**
   - Fill out [`.github/pull_request_template.md`](.github/pull_request_template.md).
   - Use **Conventional Commits** for the PR title (`feat:`, `fix:`, `docs:`, `perf:`, `test:`, `refactor:`, `chore:`).
   - Link the issue with `Closes #<number>` (or **`Part of #<number>`** if other items in an umbrella issue remain open).
   - Add before/after **desktop + mobile screenshots** for UI or animation changes.
   - AI tools are fine, **but you own the PR**: review your diff, run checks yourself, never paste fake logs or AI-written self-reviews, and respond to review feedback directly.

---

## 🛠️ Tech Stack

- **Core:** React 18 + TypeScript 5.8 + Vite 8
- **3D & Physics:** Three.js + React Three Fiber + Drei + React Spring
- **Motion & Particles:** Framer Motion 13 + HTML5 Canvas 2D (`canvas-confetti`)
- **State:** Zustand 5 (env-first & URL-first store with **56 active `VITE_*` variables** in [`.env.example`](.env.example))
- **Styling:** Tailwind CSS 3.4 + dynamic HSL CSS variables (**`< 100 KiB` production CSS budget**)
- **Testing:** Vitest 3 (**35 test files / 660+ tests**) + React Testing Library

---

## 📚 Key Documentation

- [Full Contributing Guide](.github/CONTRIBUTING.md)
- [Pull Request Policy & Automation](.github/PULL_REQUEST_POLICY.md)
- [Automation System Reference](.github/docs/automation/README.md)
- [Architecture Overview](obsidian-docs/architecture.md) · [Web](https://naborajs.me/projects/birthday-bloom/docs/architecture)
- [Environment Variable Guide (`ENV_GUIDE.md`)](ENV_GUIDE.md) · [Web](https://naborajs.me/projects/birthday-bloom/docs/env-guide)
- [URL Query Parameters](obsidian-docs/URL-Parameters.md) · [Web](https://naborajs.me/projects/birthday-bloom/docs/url-parameters)
- [Developer Guide](obsidian-docs/developer-guide.md) · [Web](https://naborajs.me/projects/birthday-bloom/docs/developer-guide)
- [FAQ](obsidian-docs/faq.md)
- [Web Docs Portal (42 Obsidian Guides)](https://naborajs.me/projects/birthday-bloom/docs)
- [Code of Conduct](.github/CODE_OF_CONDUCT.md) · [Security Policy](.github/SECURITY.md)

---

## Architectural Guardrails

- Keep dependencies strictly acyclic (DAG) — keep pure helpers in `src/utils/` or leaf modules (e.g., `src/i18n/languageUtils.ts`, `src/features/core/store/relationshipUtils.ts`).
- Keep customizations **env-first** and **relationship-agnostic** (never hardcode personal names, dates, or recipient-specific text).
- Do not weaken/skip existing tests or exceed the **`< 100 KiB`** CSS bundle limit enforced by `src/test/challenger_perf_lifecycle.test.ts`.
