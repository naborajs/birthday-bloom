---
tags: [birthday, components, cinematic, react-three-fiber, ui, animations, accessibility]
aliases: [Birthday Components, Cinematic Experience, Component Suite]
---

# Birthday Components Engine

[[DOCUMENTATION_INDEX|Back to Home]]


🌐 **Canonical Web Documentation**: [3D WebGL Canvas & Component Hierarchy](https://naborajs.me/projects/birthday-bloom/docs/birthday-components)

The Birthday Bloom cinematic experience relies on an optimized suite of specialized components located inside the `src/components/birthday/` directory.

These components are conditionally orchestrated across the 4-phase state machine (`splash` $\rightarrow$ `unlock` $\rightarrow$ `intro` $\rightarrow$ `main`) via [[Index.tsx]] and [[MainBirthday.tsx]].

---

## 1. Orchestration & Gateway
- **[[MainBirthday.tsx]]**: The central dashboard and stage orchestrator for the `main` phase. Coordinates the hero header, interest badges, message card, wishes grid, cake cutting, quiz, heart tree, galleries, and footer.
- **[[SplashScreen.tsx]]**: The entry loading screen. Handles initial user gesture to unlock Web Audio playback, font preloading, and dynamic heart progress loading.
- **[[PasswordUnlock.tsx]]**: Optional frosted-glass passcode gatekeeper screen. Validates birthday dates (`MMDD`, `YYYYMMDD`, etc.) or custom passwords with vibration and shake animations.
- **[[ShareCelebrationModal.tsx]]**: Modal dialog for sharing customized URLs across WhatsApp, X, Telegram, Facebook, and LinkedIn with native Web Share API integration.
- **[[SoundManager.tsx]]**: Singleton `AudioManager` coordinating background music loop, fade-in/fade-out, and interactive sound effects (typewriter, chimes, pops, fireworks, cake cuts).

| Splash Gate | Secret Passcode Gate | Share Celebration Modal |
| :---: | :---: | :---: |
| ![Splash Screen Gate](../docs/screenshots/01-splash-screen.png) | ![Password Unlock Screen](../docs/screenshots/02-password-unlock.png) | ![Share Celebration Modal](../docs/screenshots/17-share-modal.png) |

---

## 2. Interactive Activities & Storytelling
- **[[WishDeck.tsx]]**: Swipeable physical greeting card deck with handwriting animation reveal, customizable text, and emotional balloon release mechanics.
- **[[EnvelopeLetterScene.tsx]]**: Realistic handmade parchment paper letter with 3D wax seal, gold filigree border, and interactive opening gesture.
- **[[BalloonPopGame.tsx]]**: Gamified balloon popping activity revealing celebratory words with multi-touch support and sound feedback.
- **[[BirthdayQuiz.tsx]]**: Gamified trivia quiz that adapts questions dynamically based on the celebrant's interests and relationship archetype.
- **[[CinematicIntro.tsx]]**: Multi-scene narrative timeline coordinating storytelling sequences, typing intervals, simulated chat dialogues, and grand reveal payoff.
- **[[FakeChatScene.tsx]]**: Full-viewport mobile-first Instagram DM chat recreation with iOS status bar, midnight rose mesh wallpaper, and authentic typing indicators.

| Cinematic Intro | Wax-Sealed Parchment Letter | Pop The Balloons Game |
| :---: | :---: | :---: |
| ![Cinematic Intro](../docs/screenshots/03-cinematic-intro.png) | ![Wax-Sealed Parchment Letter](../docs/screenshots/10-envelope-letter-opened.png) | ![Balloon Pop Game](../docs/screenshots/06-balloon-pop-game.png) |

| Birthday Trivia Quiz | Tinder-Style Wishes Deck | Mystery Gift Reveal Modal |
| :---: | :---: | :---: |
| ![Birthday Quiz](../docs/screenshots/11-birthday-quiz.png) | ![Wishes Deck](../docs/screenshots/12-wishes-deck.png) | ![Mystery Gift Modal](../docs/screenshots/14-mystery-gift-modal.png) |

---

## 3. The 3D & 2D Cake Cutting Experience
Powered by React Three Fiber (`@react-three/fiber`), Three.js Drei, and Framer Motion:
- **[[Cake3D.tsx]]**: Three.js 3D WebGL cake model utilizing procedural geometry, ambient lighting, contact shadows, and dynamic slicing spring physics.
- **[[CakeVisuals.tsx]]**: 2D Framer Motion celebration particle overlays (`CutSparks` and `MagicDust`) rendered during cake cutting and candle blowing.
- **[[CakeCutting.tsx]]**: 2D/3D composite interaction orchestrator managing the 4 cake stages (flavor selection, candle blow, wish making, slice cutting) and reduced motion adaptation.
- **[[CakeKnife3D.tsx]]**: Animated 3D pastry knife rendered inside `Cake3D.tsx` and driven by the current cake-cutting phase.
- **[[CakeTypes.ts]]**: TypeScript definitions for cake variants, geometries, and slice angles.

| 3D Cake Flavor Selector | 3D Candle Blow & Slicing |
| :---: | :---: |
| ![Cake Flavor Picker](../docs/screenshots/07-cake-cutting.png) | ![3D Cake with Candle](../docs/screenshots/08-cake-cutting-sliced.png) |

---

## 4. Memories & Media
- **[[PhotoGallery.tsx]]**: Polaroid-style 3D-tilt slider gallery with caption reveal, lightbox expansion, and automatic multi-language placeholder card when custom photos are omitted.
- **[[VideoGallery.tsx]]**: Video memories gallery supporting YouTube embeds and direct MP4/WebM/OGG videos (case-insensitive extensions, query strings and fragments). Direct videos use native controls, an optional poster and optional WebVTT caption tracks supplied by the component caller, and a localized fallback if playback fails. Videos without a supplied caption file do not advertise an empty caption track. For remote WebVTT tracks, callers may set `crossOrigin="anonymous"` (or `"use-credentials"` when required); both the video and caption origins must allow the dashboard origin via CORS (credentials require an explicit origin and `Access-Control-Allow-Credentials: true`). Omit this option for media without CORS headers. Only recognized YouTube (including privacy-enhanced embeds) and Vimeo player routes use iframes; other admitted media URLs, including local query-based download URLs, use native playback and the error fallback. Replace unsupported arbitrary iframe player URLs in existing configurations with a supported YouTube/Vimeo URL or a direct MP4, WebM, or OGG media URL; arbitrary iframe hosts are not embedded. The deployment must allow a player origin in its frame-src policy for the embed to load.
- **[[SpecialMemories]] / [[FinalSurprise.tsx]]**: Grand finale celebration screen with memory cards, closing video (using the same player routing or native media controls), and celebration replay button.

| Polaroid Memories Gallery | Special Video Memories Gallery |
| :---: | :---: |
| ![Photo Memories](../docs/screenshots/05-photo-gallery.png) | ![Video Memories](../docs/screenshots/16-video-gallery.png) |

---

## 5. Ambient & Sensory Effects Layer
High-performance 60fps ambient visual effects running across mobile and desktop:
- **[[PremiumFireworks.tsx]]**: HTML5 Canvas 2D fireworks particle engine with realistic physics, gravity, and color blending.
- **[[SparkleRain.tsx]]**: Ambient falling sparkle canvas with alpha falloff.
- **[[FireflyEffect.tsx]]**: Organic glowing fireflies floating across the screen.
- **[[ShootingStars.tsx]]**: Ambient diagonal shooting star streaks.
- **[[EmojiCursorTrail.tsx]]**: Interactive mouse and touch cursor trail spawning relationship-tailored emojis.
- **[[Balloons.tsx]]**: Floating SVG balloons with physics drift and interactive click-to-pop sound effects.
- **[[Confetti.tsx]]**: Layered multi-cannon confetti bursts powered by `canvas-confetti`.
- **[[FloatingElements.tsx]]**: Ambient floating emoji and token particles with parallax depth.
- **[[Sparkles.tsx]]**: SVG star sparkles and glowing ambient orbs.

| Hero Celebration Stage | Interactive Action Buttons |
| :---: | :---: |
| ![Grand Celebration Hero Stage](../docs/screenshots/04-hero-celebration.png) | ![Celebration Action Buttons](../docs/screenshots/15-celebration-buttons.png) |

---

## 6. Climax & Finale
- **[[HeartTree.tsx]]**: The emotional visual climax of the celebration. Draws an SVG tree using `requestAnimationFrame` where branches bloom into hearts.
- **[[HeartProgression.tsx]]**: Multi-stage SVG heart progress tracker used across splash and reveal screens.

![Growing Heart Tree](../docs/screenshots/16-heart-tree.png)

---

## 7. Architecture Overview

![Birthday Bloom Celebration Architecture](../docs/diagrams/01-celebration-architecture.jpg)

---

## 8. Accessibility & ARIA Specifications

All interactive components follow strict WAI-ARIA authoring practices:
- **Interactive Triggers**: Explicit `aria-label`, `role="button"`, and `tabIndex={0}` for keyboard and screen reader parity.
- **Modals & Dialogs**: `role="dialog"`, `aria-modal="true"`, and automatic focus restoration.
- **Form Controls**: Explicit labels and accessible validation error announcements.

---
#obsidian #documentation #birthday-bloom #vault #components #accessibility

---

## 🔍 Scope Boundaries

### What is Present:
- React Three Fiber (R3F) Scene Graph (`<Canvas>`, `Cake3D.tsx`, `CakeKnife3D.tsx`, `ParticleField.tsx`), Raycast Physics & Slicing Math, Contact Shadows & Procedural Lighting.

### What is NOT Present:
- Audio synthesis and frequency modulation (see [[Celebration-Sound-and-Sensory-Design#Web-Audio-API-Graph-Architecture|Sound & Sensory Design]]), Text template token substitution (see [[template-architecture#Token-Replacement-Lexer|Template Architecture]]).

---

## 🏛️ v3.5 Untangled Architecture & Leaf Topology
As part of the v3.5 architectural untangling, this module participates in a strict Directed Acyclic Graph (DAG):
- **Core Domain Normalizers**: `src/features/core/store/relationshipUtils.ts` standardizes relationship archetypes and gender inputs without coupling to state stores.
- **Acyclic Locale Resolution**: `src/i18n/languageUtils.ts` acts as an isolated leaf module for canonical locale code resolution (`en`, `bn`, `hi`, `fr`), breaking circular dependency cycles.
- **Inverted Date & Security Dependency**: `src/utils/dateUtils.ts` houses the foundational `parseRawBirthdayDate` and `formatDateByPattern` utilities, while `password.ts` consumes date formatting cleanly.
- **O(1) Template Catalog**: `src/features/core/store/SuperPersonalizedLogic.ts` executes multilingual letter generation via declarative catalog lookups.
- **Verified Integrity**: 470/470 automated tests passing across 24 test suites with 0 bundle budget violations.
