# Audio Management & Audio Pools

> **Canonical Web Route**: [`/docs/audio-manager`](https://naborajs.me/projects/birthday-bloom/docs/audio-manager)  
> **Repository**: [naborajs/birthday-bloom](https://github.com/naborajs/birthday-bloom) | **Version**: v3.6.0

## Overview
HTMLAudioElement pooling, volume cross-fades, haptic vibration feedback, and mute state.

## Architecture & Integration
This module operates under Birthday Bloom's **v3.5 Directed Acyclic Graph (DAG)** architecture:
- Centralized domain normalizers ensure zero logic duplication across builds and query strings.
- Leaf utility modules (`languageUtils.ts`, `relationshipUtils.ts`, `dateUtils.ts`) eliminate circular dependency hazards.
- Automated unit and integration tests run with Vitest (`npm test`).

## Implementation Details
For complete details and source code references, see the corresponding obsidian notes in `obsidian-docs/` and interactive web demonstrations at [birthday-bloom.naborajs.me](https://birthday-bloom.naborajs.me).
