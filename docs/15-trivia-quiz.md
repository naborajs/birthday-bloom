# Interactive Birthday Trivia Quiz

> **Canonical Web Route**: [`/docs/trivia-quiz`](https://naborajs.me/projects/birthday-bloom/docs/trivia-quiz)  
> **Repository**: [naborajs/birthday-bloom](https://github.com/naborajs/birthday-bloom) | **Version**: v3.6.0

## Overview
Customizable multiple-choice questions, score celebration triggers, and hint reveals.

## Architecture & Integration
This module operates under Birthday Bloom's **v3.5 Directed Acyclic Graph (DAG)** architecture:
- Centralized domain normalizers ensure zero logic duplication across builds and query strings.
- Leaf utility modules (`languageUtils.ts`, `relationshipUtils.ts`, `dateUtils.ts`) eliminate circular dependency hazards.
- Automated unit and integration tests run with Vitest (`npm test`).

## Implementation Details
For complete details and source code references, see the corresponding obsidian notes in `obsidian-docs/` and interactive web demonstrations at [birthday-bloom.naborajs.me](https://birthday-bloom.naborajs.me).
