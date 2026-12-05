# Third-party inventory

Tool and runtime inventory for the VENGEANCE campaign contributions. Use this entry in the team-wide submission inventory and Slide 42.

## Chapter 1 baseline

| Name | Version | Category |
| --- | --- | --- |
| OpenAI Codex / ChatGPT | Managed service | AI development tools |
| Google Antigravity (Gemini) | Managed service | AI UI/UX & frontend coding assistant |
| `awesome-gamedev-agent-skills` | Installed collection | Development guidance used for routing, RPGs, game AI, save systems, game jams, and game documentation |
| Node.js | 26.14.0 | Development and test runtime |
| TypeScript | 6.0.3 | Compiler |
| Mermaid | 11.17.2 | Diagram syntax validation |
| jsdom | 31.0.1 | Temporary diagram validation environment |
| Expo | 58.0.26 | Existing runtime dependency |
| Expo Router | 58.0.32 | Existing runtime dependency |
| React | 19.3.1 | Existing runtime dependency |
| React Native | 0.88.1 | Existing runtime dependency |
| React Native Reanimated | 4.7.1 | Existing runtime dependency (combat & HUD motion) |
| i18next / react-i18next | 27.1.5 / 18.0.2 | Existing runtime dependency (EN/VI localization) |
| Supabase JS | 2.119.2 | Existing runtime dependency |
| Zustand | 5.1.0 | Existing runtime dependency |
| Zod | 4.6.7 | Existing runtime dependency |

The [application lockfile](package-lock.json) lists the complete dependency versions. The Chapter 1
backend contribution introduced zero runtime dependencies, imported assets, and runtime AI integrations.
The integrated Chapter 1 frontend added art under `assets/chapter_1/`. The team-wide inventory should
record its provenance, licenses, and any asset-generation tools.

## Chapter 2 backend and compatibility review

| Name | Version | Use |
| --- | --- | --- |
| OpenAI Codex / ChatGPT | Managed service | AI-assisted implementation, review, tests, and documentation |
| `awesome-gamedev-agent-skills` | Installed collection | RPG, game AI, save-system, and game-jam guidance |
| `code-review` | Installed skill | Standards and gameplay specification review |
| Node.js | 26.14.0 | Campaign command and fixture runtime |
| tsx | 4.23.15 | Local game-rule test runner |
| TypeScript and Expo | 6.0.3 / 58.0.26 | Typecheck and web export |

The Chapter 2 backend added no runtime dependencies, imported assets, or runtime AI integrations.
It used Chapter 1 fallback art at delivery. The integrated Chapter 2 maps, sprites, and effects
are tracked in `assets/chapter_2/`. Record their provenance, licenses, and generation tools in the
team inventory.

## Chapter 3 backend and story fragments

| Name | Use |
| --- | --- |
| OpenAI Codex / ChatGPT | Implementation, regression checks, balance fixtures, localization, and handoff |
| `awesome-gamedev-agent-skills` | RPG, game AI, save-system, and game-jam guidance |
| `code-review` | Pre-commit standards and specification review |
| Node.js, tsx, TypeScript, Expo | Campaign fixtures, game-rule checks, typecheck, and offline web export |
| Team-supplied hackathon design archive | Source for the Chapter 3 asset mapping and the Chapters 1–3 narrative. The gallery reuses the existing `assets/painted/` PNGs. |

This contribution adds no runtime dependencies, runtime AI services, or imported binary assets.
Record the archive’s art provenance, licenses, and any asset-generation tools in the team inventory
when the Chapter 3 sprites and maps are integrated.
