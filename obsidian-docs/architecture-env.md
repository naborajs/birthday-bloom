---
tags: [architecture, env, configuration, store, zustand, i18n, localization]
aliases: [Env Architecture, Store Flow, Configuration Lifecycle]
---

# Environment & Configuration Architecture

[[DOCUMENTATION_INDEX|Back to Home]] | [[ENV_GUIDE|Env Customization Guide]] | [[setup-french|French Localization]] | [[setup-bengali|Bengali Localization]] | [[setup-hindi|Hindi Localization]] | [[Template-System-Deep-Dive|Template System]]


🌐 **Canonical Web Documentation**: [Env Lifecycle & Store Hydration](https://naborajs.me/projects/birthday-bloom/docs/architecture-env)

Birthday Bloom is built around an **Environment-First Reactive Architecture**. The entire application — including theme colors, relationship tones, interactive scenes, and multi-language localization (English, French, Hindi, Bengali) — can be completely personalized without touching React components or JSX.

-## 🏗 1. The Configuration Lifecycle & Dual-Hydration Flow

Birthday Bloom supports dual-channel runtime hydration: static environment variables compiled into the bundle, and real-time dynamic URL query parameters evaluated on browser load.

```
                       ┌───────────────────────────────┐
                       │     .env.local / Host Env     │
                       │  (Vercel, Netlify, Amplify)   │
                       └───────────────┬───────────────┘
                                       │ (Vite build / HMR)
                                       ▼
                       ┌───────────────────────────────┐
                       │       import.meta.env         │
                       │      (Static Defaults)        │
                       └───────┬───────────────┬───────┘
                               │               │
                               │               │  ┌───────────────────────────────┐
                               │               │  │    window.location.search     │
                               │               │  │    (URL Query Parameters)     │
                               │               │  └───────────────┬───────────────┘
                               │               │                  │
                               │               │                  ▼
                               │               │  ┌───────────────────────────────┐
                               │               │  │    src/features/core/store/   │
                               │               │  │         urlParams.ts          │
                               │               │  └───────────────┬───────────────┘
                               │               │                  │ (Overrides)
                               ▼               ▼                  ▼
                       ┌──────────────────────────────────────────────────┐
                       │      src/features/core/store/useBirthdayStore.ts │
                       │ - Merges URL params over env static defaults     │
                       │ - Language normalization (en / fr / hi / bn)     │
                       │ - Family template profile merge & mood resolution│
                       └───────────────────────┬──────────────────────────┘
                                               │
                               ┌───────────────┴───────────────┐
                               ▼                               ▼
               ┌───────────────────────────────┐ ┌───────────────────────────────┐
               │   src/features/core/theme/    │ │     src/i18n/ Translation     │
               │      useDynamicTheme.ts       │ │   - getTranslation(lang)      │
               │ - Generates HSL/RGB palettes  │ │   - Fallback lookup & regex   │
               │ - Injects tokens into :root   │ │   - Live locale reactivity    │
               └───────────────┬───────────────┘ └───────────────┬───────────────┘
                               │                                 │
                               └────────────────┬────────────────┘
                                                ▼
                               ┌───────────────────────────────┐
                               │       React Scenes & UI       │
                               │ - SplashScreen / Intro        │
                               │ - CakeCutting (3D & physics)  │
                               │ - PhotoGallery & WishDeck     │
                               │ - HeartTree finale            │
                               └───────────────────────────────┘
```

---

## 🧩 2. Parsing & Fallback Layers

All environment variables pass through specialized sanitization and parser utilities in `useBirthdayStore.ts`:

1. **`parseEnvString(...values: unknown[]): string`**
   - Evaluates arguments in priority order.
   - Filters out `undefined`, `null`, `"undefined"`, `"null"`, and empty whitespace.
   - Returns the first valid trimmed string or `""`.

2. **`parseEnvBoolean(value: unknown, fallback: boolean): boolean`**
   - Normalizes truthy strings: `['true', '1', 'yes', 'on', 'enabled']` → `true`.
   - Normalizes falsy strings: `['false', '0', 'no', 'off', 'disabled']` → `false`.
   - Falls back safely to `fallback` boolean.

3. **`parseEnvNumber(value: unknown, fallback: number | null): number | null`**
   - Parses integer radix 10 and validates `Number.isFinite`.
   - Falls back safely to `fallback` number.

4. **`parseEnvList(...values: unknown[]): string[]`**
   - Supports both JSON arrays (e.g. `["photo1.jpg", "photo2.jpg"]`) and delimiter-separated strings (comma `,`, newline `\n`, or pipe `|`).

5. **`parseEnvJson<T>(value: unknown): T | null`**
   - Safely parses complex JSON profiles (e.g. `VITE_FAMILY_PROFILE_JSON`) with `try/catch` error shielding.

---

## 🌐 3. Multi-Language (i18n) Normalization & Fallback Flow

Localization is resolved in `src/i18n/index.ts` and `src/features/core/store/useBirthdayStore.ts`:

### A. Alias Normalization
The raw environment string (`VITE_LANGUAGE` or `VITE_LANG`) is lowercased and trimmed:
- `"fr"`, `"french"`, `"francais"`, `"française"`, `"francaise"` $\rightarrow$ `'fr'` (French)
- `"bn"`, `"bengali"`, `"bangla"` $\rightarrow$ `'bn'` (Bengali)
- `"hi"`, `"hindi"`, `"hi-IN"` $\rightarrow$ `'hi'` (Hindi)
- All other values (or unset) $\rightarrow$ `'en'` (English default)

### B. Recursive Dictionary Lookup with Fallback
When a component calls `t('path.to.key', params)`:
1. The engine checks the active language dictionary (`frTranslations`, `bnTranslations`, `hiTranslations`, or `enTranslations`).
2. If the key exists, it retrieves the string and performs regex-based placeholder interpolation (`{{name}}` $\rightarrow$ value).
3. If the key is missing in French, Hindi, or Bengali, the engine **transparently falls back to `enTranslations`** at runtime, ensuring the UI never displays broken blanks or throws exceptions.
4. If missing in all dictionaries, the literal `keyPath` is returned safely.

---

## 🛠 4. Contributor Guide: Adding a New Environment Variable

Follow this 5-step checklist whenever introducing a new configurable option:

### Step 1: Update `.env.example`
Add the key with type comments and sensible default values:
```env
# Interactive particle burst count on click (default: 25)
VITE_PARTICLE_COUNT=25
```

### Step 2: Update `BirthdayConfig` Interface
In `src/features/core/store/useBirthdayStore.ts`:
```typescript
export interface BirthdayConfig {
    // ...
    particleCount?: number;
}
```

### Step 3: Parse and Assign in Store
In `src/features/core/store/useBirthdayStore.ts`:
```typescript
const envParticleCount = parseEnvNumber(import.meta.env.VITE_PARTICLE_COUNT, 25) ?? 25;

export const useBirthdayStore = create<BirthdayStore>((set, get) => ({
    config: {
        // ...
        particleCount: envParticleCount,
    },
    // ...
}));
```

### Step 4: Consume in Component
In your target React component:
```tsx
const particleCount = useBirthdayStore(state => state.config.particleCount ?? 25);
```

### Step 5: Add Unit Tests & Documentation
1. Add test assertions in `src/test/example.test.ts`.
2. Update the reference table in `obsidian-docs/ENV_GUIDE.md` and `README.md`.

---

## 🧬 5. Family & Relationship System Integration

For relationship-driven customization:
- `VITE_FAMILY_MEMBER_TYPE` hydrates a full `FamilyMemberProfile` from `src/features/core/models/familyTemplates.ts`.
- `SuperPersonalizedLogic.ts` reads the profile to dynamically produce personalized storytelling, memories, and quiz questions in English, Hindi, and Bengali.
- For instructions on creating new relationship types, see [[Template-System-Deep-Dive]].

---
#obsidian #documentation #birthday-bloom #vault #architecture #env #i18n

---

## 🔍 Scope Boundaries

### What is Present:
- 3-Tier Hierarchy of Truth (URL Query Params > `.env.local` Variables > Zustand Defaults), Interactive Cable Patching & Wiring Lab, Type Coercion Logic.

### What is NOT Present:
- High-level aesthetic discussions (see [[Emotional-Psychology-and-UX#Pacing-and-Tension-Theory|Emotional Psychology]]), CSS design token class lists (see [[UI-Components#Component-Token-Specifications|UI Components]]).

---

## 🏛️ v3.5 Untangled Architecture & Leaf Topology
As part of the v3.5 architectural untangling, this module participates in a strict Directed Acyclic Graph (DAG):
- **Core Domain Normalizers**: `src/features/core/store/relationshipUtils.ts` standardizes relationship archetypes and gender inputs without coupling to state stores.
- **Acyclic Locale Resolution**: `src/i18n/languageUtils.ts` acts as an isolated leaf module for canonical locale code resolution (`en`, `bn`, `hi`, `fr`), breaking circular dependency cycles.
- **Inverted Date & Security Dependency**: `src/utils/dateUtils.ts` houses the foundational `parseRawBirthdayDate` and `formatDateByPattern` utilities, while `password.ts` consumes date formatting cleanly.
- **O(1) Template Catalog**: `src/features/core/store/SuperPersonalizedLogic.ts` executes multilingual letter generation via declarative catalog lookups.
- **Verified Integrity**: 470/470 automated tests passing across 24 test suites with 0 bundle budget violations.
