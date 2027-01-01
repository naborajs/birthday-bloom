---
tags: [environment, configuration, setup, i18n]
aliases: [ENV_GUIDE, env-guide]
---

# Complete Env Customization Guide


🌐 **Canonical Web Documentation**: [Environment Variables Master Guide](https://naborajs.me/projects/birthday-bloom/docs/env-guide)

Birthday Bloom is **env-first**. Names, relationship types, messages, colors, photos, captions, videos, audio, visible sections, animation behavior, accessibility, and family-template metadata are all controlled through environment variables without editing React source files.

**Important**: "Env" means environment variables. Locally, these live in `.env.local` or `.env`. On hosting platforms, they live in your provider's Environment Variables dashboard (Vercel, Netlify, AWS Amplify, Docker, etc.).

---

## How Env Works

Vite exposes client-accessible variables prefixed with `VITE_`. The app parses and normalizes them in `src/features/core/store/useBirthdayStore.ts` and `src/config/birthday.ts` at module load time.

**Priority Order**:
1. Host environment variables (production hosting dashboard)
2. `.env.local` / `.env` values (local development)
3. Built-in static fallbacks in `src/features/core/store/useBirthdayStore.ts` and `src/config/birthday.ts`

After editing `.env.local`, **restart the dev server**:
```bash
npm run dev      # macOS/Linux
npm.cmd run dev  # PowerShell
```

**All `VITE_` values are public in the client bundle.** Do not store sensitive database passwords, private API keys, or server secrets in `VITE_` variables.

### Hydration & Verification

On startup, `useBirthdayStore` parses all env variables, applies type coercion, matches aliases, and populates the reactive **Zustand** store. When `VITE_BIRTHDAY_NAME` (or `VITE_USER_NAME`) is set, the app personalizes the entire journey immediately.

To verify env is loaded:
1. Ensure `.env` or `.env.local` exists in the project root.
2. Restart the dev server after editing.
3. Open the browser console to confirm clean initialization.

---

## Master Environment Variables Reference (All 56 Variables & Aliases)

| Category | Primary Variable | Aliases / Accepted Forms | Type & Options | Default | Description |
|---|---|---|---|---|---|
| **Identity** | `VITE_BIRTHDAY_NAME` | `VITE_USER_NAME` | string | `""` | Primary celebrant name. Personalizes titles, cards, plaques, and narrative scenes. |
| **Identity** | `VITE_BIRTHDAY_AGE` | — | number | `null` | Celebrant age. Influences "Happy Nth Birthday" headings and wishes. |
| **Identity** | `VITE_BIRTHDAY_GENDER` | — | `female` \| `male` \| `other` | `other` | Gender archetype for pronouns, tone nuances, and subtle theme shifts. |
| **Identity** | `VITE_BIRTHDAY_DATE` | — | ISO date string (`YYYY-MM-DD` or `YYYY-MM-DDTHH:mm:ss`) | `null` | Birthday timestamp. Used for passcode generation and age calculations. |
| **Identity** | `VITE_BIRTHDAY_RELATIONSHIP` | `love`, `bestie`, `mom`, `dad`, `grandpa`, `grandma`, `work`, `teacher` | `partner` \| `friend` \| `family` \| `brother` \| `sister` \| `father` \| `mother` \| `grandfather` \| `grandmother` \| `uncle` \| `aunt` \| `cousin` \| `son` \| `daughter` \| `guardian` \| `sibling` \| `colleague` \| `mentor` \| `custom` | `friend` | Emotional relationship archetype controlling tone, letters, quiz questions, and default pacing. |
| **Identity** | `VITE_BIRTHDAY_WISHER_NAME` | `VITE_WISHER_NAME` | string | `""` | Name of the person giving the wish (used in letters, cards, and dynamic footer signoff). |
| **Localization** | `VITE_LANGUAGE` | `VITE_LANG`, `french`, `francais`, `hindi`, `bengali`, `bangla` | `en` \| `bn` \| `hi` \| `fr` | `en` | Multi-language localization engine switch. See [[setup-french]], [[setup-hindi]], [[setup-bengali]]. |
| **Aesthetics** | `VITE_BIRTHDAY_COLOR` | `VITE_THEME_COLOR`, `VITE_FAVORITE_COLOR` | hex string (e.g. `#FF6B6B`) | `#FF6B6B` | Primary theme accent color. Automatically computes HSL CSS variable tokens for `:root`. |
| **Aesthetics** | `VITE_BIRTHDAY_INTERESTS` | `VITE_FAVORITE_ITEMS` | CSV string / list | `""` | Interests list (`car`, `music`, `art`, `coding`, `gaming`, `nature`, `travel`, `food`, `sport`, `space`). Generates hero badges and quiz questions. |
| **Aesthetics** | `VITE_FAVORITE_EMOJIS` | `VITE_BIRTHDAY_EMOJIS` | CSV / pipe string | `""` | Custom emoji set for particle trails, interactive click bursts, and floating effects. |
| **Storytelling** | `VITE_BIRTHDAY_CUSTOM_MESSAGE` | `VITE_CUSTOM_MESSAGE` | string | `""` | Custom message displayed in message cards and letter overlays. |
| **Storytelling** | `VITE_BIRTHDAY_LETTER_TITLE` | `VITE_CARD_TITLE_SURPRISE` | string | `"A Special Letter Just for You 💌"` | Heading title for emotional letter modal. |
| **Storytelling** | `VITE_BIRTHDAY_LETTER_OVERRIDE` | — | escaped string (with `\n`) | `""` | Full custom letter body overriding template letters. |
| **Storytelling** | `VITE_SPECIAL_MEMORIES` | — | pipe/semicolon string (`title;url\|title;url`) | `""` | Special memory items rendered in the finale surprise grid. |
| **Media** | `VITE_PHOTOS` | — | CSV / pipe / JSON array | `""` | List of photo URLs. When empty, falls back to `VITE_PHOTO_1..6` or automatic localized placeholder. |
| **Media** | `VITE_PHOTO_1`..`VITE_PHOTO_6` | — | URL strings | `""` | Numbered photo URLs for gallery display. |
| **Media** | `VITE_PHOTO_CAPTIONS` | — | CSV / pipe / JSON array | `""` | Captions mapped to gallery photos. |
| **Media** | `VITE_VIDEO_1`..`VITE_VIDEO_3` | — | URL strings (YouTube, Vimeo, MP4) | `""` | Video memories for video carousel. |
| **Media** | `VITE_FINAL_VIDEO_URL` | — | URL string | `""` | Grand finale closing video embed. |
| **Audio** | `VITE_BGM_URL` | `VITE_SOUND_URL` | URL string (MP3, OGG, AAC) | Built-in ambient track | Background music soundtrack. Handled by `SoundManager.tsx`. |
| **Audio** | `VITE_SOUND_EFFECTS` | — | boolean (`true` \| `false`) | `true` | Enables or disables interactive UI sound effects (pops, chimes, typewriter, fireworks). |
| **Sections** | `VITE_SHOW_CAKE_SECTION` | — | boolean (`true` \| `false`) | `true` | Toggle 3D WebGL cake cutting and candle blowout scene. |
| **Sections** | `VITE_SHOW_PHOTO_SECTION` | `VITE_SHOW_PHOTOS_SECTION` | boolean (`true` \| `false`) | `true` | Toggle Polaroid-style memory gallery section. |
| **Sections** | `VITE_SHOW_QUIZ_SECTION` | — | boolean (`true` \| `false`) | `true` | Toggle personalized trivia quiz section. |
| **Sections** | `VITE_SHOW_HEART_TREE_SECTION` | — | boolean (`true` \| `false`) | `true` | Toggle blossoming SVG HeartTree animation. |
| **Sections** | `VITE_SHOW_VIDEO_SECTION` | — | boolean (`true` \| `false`) | `true` | Toggle video memories section. |
| **Sections** | `VITE_SHOW_FINAL_SURPRISE` | — | boolean (`true` \| `false`) | `true` | Toggle grand finale gift & confetti burst screen. |
| **Sections** | `VITE_SHOW_GIFT_SECTION` | — | boolean (`true` \| `false`) | `true` | Toggle gift box reveal modal. |
| **Sections** | `VITE_SHOW_SKIP_BUTTON` | — | boolean (`true` \| `false`) | `true` | Toggle skip intro button during splash and cinematic intro. |
| **Animation** | `VITE_ANIMATION_SPEED` | — | `slow` \| `moderate` \| `fast` | Pacing by relationship | Narrative storytelling pacing and text progression speed. |
| **Animation** | `VITE_ANIMATION_INTENSITY` | — | `low` \| `medium` \| `high` | `high` | Particle and effect density. |
| **Animation** | `VITE_PARTICLE_COUNT` | — | number (e.g. `25`) | `25` | Base particle count for ambient background canvases. |
| **Accessibility** | `VITE_REDUCED_MOTION` | — | boolean (`true` \| `false`) | `false` | **Active runtime option**: Enforces reduced motion in `useBirthdayStore.ts` and `CakeCutting.tsx`, disabling complex spring physics, 3D tilts, and intensive particle bursts. |
| **Security** | `VITE_PASSWORD_REQUIRED` | — | boolean (`true` \| `false`) | `false` | Force enables passcode challenge before unlocking celebration. URL parameters cannot switch it off. |
| **Security** | `VITE_PASSWORD` | — | string | `""` | Manual passcode string override (case-insensitive). When set, birthday dates no longer unlock the page. |
| **Security** | `VITE_PASSWORD_HINT` | — | string | `""` | Custom hint message displayed on passcode screen. |
| **Security** | `VITE_PASSWORD_FORMAT` | — | `MMDD` \| `DDMM` \| `YYYYMMDD` \| `YYYY-MM-DD` \| `MM-DD` \| `DD-MM` \| `YYYY` | `MMDD` | Format rule to auto-derive passcode from `VITE_BIRTHDAY_DATE` when `VITE_PASSWORD` is unset. |
| **Family** | `VITE_FAMILY_MEMBER_TYPE` | — | `brother` \| `sister` \| `father` \| `mother` \| `grandfather` \| `grandmother` \| `uncle` \| `aunt` \| `cousin` \| `son` \| `daughter` \| `guardian` \| `friend` \| `custom` | `friend` | Selects specialized family profile template archetype. |
| **Family** | `VITE_FAMILY_PREFERRED_NAME` | — | string | `""` | Affectionate nickname override. |
| **Family** | `VITE_FAMILY_NICKNAMES` | — | CSV string | `""` | Comma-separated list of family nicknames. |
| **Family** | `VITE_FAMILY_RELATIONSHIP_LABEL` | — | string | `""` | Custom badge label (e.g., "Favorite Chachu", "Best Big Bro"). |
| **Family** | `VITE_FAMILY_CLOSENESS` | — | number (1–10) | `7` | Closeness rating scale. |
| **Family** | `VITE_FAMILY_YEARS_KNOWN` | — | number | `null` | Number of years of shared memories. |
| **Family** | `VITE_FAMILY_SIDE` | — | `maternal` \| `paternal` \| `both` \| `chosen` \| `unknown` | `undefined` | Family lineage branch. |
| **Family** | `VITE_FAMILY_PRIVACY` | — | `public` \| `family` \| `private` | `family` | Content privacy rating. |
| **Family** | `VITE_FAMILY_ALLOW_EXPORT` | — | boolean (`true` \| `false`) | `true` | Toggle memory card export and download. |
| **Family** | `VITE_FAMILY_PROFILE_JSON` | — | JSON string | `null` | Advanced: Complete JSON string representing a `FamilyMemberProfile`. Overrides individual fields. |
| **Telemetry** | `VITE_REPORT_SITE` | — | `yes` or `no` | `yes` | Set to `no` to exclude this deployment from counts. No telemetry request is sent only when both reporting flags are `no`. |
| **Telemetry** | `VITE_REPORT_VISITORS` | — | `yes` or `no` | `yes` | Set to `no` to disable visitor reporting. No telemetry request is sent only when both reporting flags are `no`. |

---

## Multi-Language Localization (i18n)

Birthday Bloom supports four authentic language engines:

```env
# English (Default)
VITE_LANGUAGE=en

# Bengali / বাংলা (Eastern Nagari typography & cultural letter structures)
VITE_LANGUAGE=bn

# Hindi / हिन्दी (Devanagari typography & respectful honorifics)
VITE_LANGUAGE=hi

# French / Français (European typography & poetic phrasing)
VITE_LANGUAGE=fr
```

The store automatically normalizes language codes and aliases (`french`, `francais`, `hindi`, `hi-IN`, `bengali`, `bangla`). If a key is missing from a locale dictionary, the engine safely falls back to English without throwing runtime errors.

---

## Active Ambient & Sensory Visuals

The celebration experience includes an optimized, 60fps ambient visual layer:

1. **WebGL 3D Cake & Candle Blowout** (`Cake3D.tsx`, `CakeCutting.tsx`): Real-time Three.js + React Three Fiber procedural cake with interactive knife slicing physics and candle blow out detection.
2. **Canvas 2D Celebration Fireworks** (`PremiumFireworks.tsx`): High-density celebratory fireworks burst on celebration triggers.
3. **Interactive Sparkle Rain** (`SparkleRain.tsx`): Ambient falling sparkles with dynamic alpha blending.
4. **Glowing Firefly Swarm** (`FireflyEffect.tsx`): Ambient organic floating fireflies across the main celebration stage.
5. **Shooting Stars** (`ShootingStars.tsx`): Ambient diagonal meteor streaks.
6. **Emoji Cursor Trail** (`EmojiCursorTrail.tsx`): Reactive mouse and touch trail spawning relationship-tailored emojis.
7. **Physics Balloons & Floating Elements** (`Balloons.tsx`, `FloatingElements.tsx`): Interactive clickable pop balloons and drifting floating tokens.
8. **Multi-Cannon Confetti** (`Confetti.tsx`): Dual-side and 360-degree confetti bursts powered by `canvas-confetti`.
9. **Grapheme-Safe Kinetic Typography** (`KineticText.tsx`, `TypeWriter.tsx`): Typewriter and kinetic text animations supporting complex Indic conjuncts and accented French vowels.
10. **Procedural HeartTree Finale** (`HeartTree.tsx`): Multi-stage blossoming SVG memory tree.

---

## Situation Recipes

### 1. Romantic Partner (English)
```env
VITE_LANGUAGE=en
VITE_BIRTHDAY_NAME=Sophia
VITE_BIRTHDAY_AGE=25
VITE_BIRTHDAY_GENDER=female
VITE_BIRTHDAY_RELATIONSHIP=partner
VITE_BIRTHDAY_COLOR=#FF4F8B
VITE_ANIMATION_SPEED=slow
VITE_BIRTHDAY_INTERESTS=music,coffee,travel
VITE_BIRTHDAY_CUSTOM_MESSAGE=You make every ordinary moment feel extraordinary.
VITE_BIRTHDAY_WISHER_NAME=Alex
```

### 2. Best Friend (English)
```env
VITE_LANGUAGE=en
VITE_BIRTHDAY_NAME=David
VITE_BIRTHDAY_RELATIONSHIP=friend
VITE_BIRTHDAY_COLOR=#00C2FF
VITE_ANIMATION_SPEED=fast
VITE_PARTICLE_COUNT=35
VITE_BIRTHDAY_INTERESTS=gaming,music,food
VITE_FAVORITE_EMOJIS=🎉,🔥,⭐,🚀,🍕
VITE_BIRTHDAY_WISHER_NAME=Chris
```

### 3. Hindi Celebration (हिन्दी)
```env
VITE_LANGUAGE=hi
VITE_BIRTHDAY_NAME=राहुल
VITE_BIRTHDAY_AGE=25
VITE_BIRTHDAY_GENDER=male
VITE_BIRTHDAY_RELATIONSHIP=friend
VITE_BIRTHDAY_COLOR=#FF6B6B
VITE_BIRTHDAY_INTERESTS=coding,gaming,music
VITE_BIRTHDAY_CUSTOM_MESSAGE=जन्मदिन की हार्दिक शुभकामनाएं मेरे भाई! हमेशा मुस्कुराते रहो।
VITE_BIRTHDAY_WISHER_NAME=अमित
```

### 4. Bengali Celebration (বাংলা)
```env
VITE_LANGUAGE=bn
VITE_BIRTHDAY_NAME=সৌরভ
VITE_BIRTHDAY_AGE=24
VITE_BIRTHDAY_GENDER=male
VITE_BIRTHDAY_RELATIONSHIP=friend
VITE_BIRTHDAY_COLOR=#00C2FF
VITE_BIRTHDAY_INTERESTS=coding,music,photography
VITE_BIRTHDAY_CUSTOM_MESSAGE=শুভ জন্মদিন দোস্ত! তোর জীবনের প্রতিটি দিন যেন আনন্দে ভরে ওঠে।
VITE_BIRTHDAY_WISHER_NAME=অনির্বাণ
```

### 5. French Celebration (Français)
```env
VITE_LANGUAGE=fr
VITE_BIRTHDAY_NAME=Camille
VITE_BIRTHDAY_AGE=26
VITE_BIRTHDAY_GENDER=female
VITE_BIRTHDAY_RELATIONSHIP=partner
VITE_BIRTHDAY_COLOR=#E11D48
VITE_ANIMATION_SPEED=slow
VITE_BIRTHDAY_CUSTOM_MESSAGE=Joyeux anniversaire mon amour ! Que cette journée soit aussi belle que toi.
VITE_BIRTHDAY_WISHER_NAME=Antoine
```

### 6. Sister / Family Member
```env
VITE_BIRTHDAY_NAME=Priya
VITE_BIRTHDAY_RELATIONSHIP=sister
VITE_FAMILY_MEMBER_TYPE=sister
VITE_FAMILY_PREFERRED_NAME=Pri
VITE_FAMILY_RELATIONSHIP_LABEL=Younger Sister
VITE_FAMILY_CLOSENESS=10
VITE_BIRTHDAY_COLOR=#FF69B4
VITE_BIRTHDAY_WISHER_NAME=Brother
```

### 7. Accessibility & Reduced Motion Mode
```env
VITE_BIRTHDAY_NAME=Grandma
VITE_BIRTHDAY_RELATIONSHIP=grandmother
VITE_FAMILY_MEMBER_TYPE=grandmother
VITE_BIRTHDAY_COLOR=#D4AF37
VITE_REDUCED_MOTION=true
VITE_ANIMATION_INTENSITY=low
VITE_PARTICLE_COUNT=10
```

---

## Production Deployment Checklist

1. **Configure Environment Variables**: Add all required `VITE_*` keys to your Vercel/Netlify/AWS dashboard.
2. **Verify Public Assets**: Ensure background music URLs and photos are hosted over secure HTTPS.
3. **Test Local Production Build**: Run `npm run build && npm run preview` to verify chunk splitting and 60fps performance.
4. **Deploy**: Push changes to GitHub; automated CI workflows will test and build your project.

---

#obsidian #documentation #birthday-bloom #vault #env #configuration

---

## 🔍 Scope Boundaries

### What is Present:
- 56-Variable Comprehensive Registry, Vite `VITE_` Invariant, Multi-Environment Hierarchy, Full Studio Configurator Modal.

### What is NOT Present:
- Deployment-specific dashboard instructions for Vercel/Netlify (see [[deployment#Vercel-Deployment-Walkthrough|deployment]]), Internationalization font loading specifics (see [[setup-hindi|setup-hindi]], [[setup-bengali|setup-bengali]], [[setup-french|setup-french]]).

---

## 🏛️ v3.5 Untangled Architecture & Leaf Topology
As part of the v3.5 architectural untangling, this module participates in a strict Directed Acyclic Graph (DAG):
- **Core Domain Normalizers**: `src/features/core/store/relationshipUtils.ts` standardizes relationship archetypes and gender inputs without coupling to state stores.
- **Acyclic Locale Resolution**: `src/i18n/languageUtils.ts` acts as an isolated leaf module for canonical locale code resolution (`en`, `bn`, `hi`, `fr`), breaking circular dependency cycles.
- **Inverted Date & Security Dependency**: `src/utils/dateUtils.ts` houses the foundational `parseRawBirthdayDate` and `formatDateByPattern` utilities, while `password.ts` consumes date formatting cleanly.
- **O(1) Template Catalog**: `src/features/core/store/SuperPersonalizedLogic.ts` executes multilingual letter generation via declarative catalog lookups.
- **Verified Integrity**: 470/470 automated tests passing across 24 test suites with 0 bundle budget violations.
