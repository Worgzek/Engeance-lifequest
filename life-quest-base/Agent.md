# LifeQuest agent guide

LifeQuest is a single-player RPG for real-life effort with a per-account cloud save. This file is the working agreement for code in this repository.

## Stack

- Expo SDK 58, React Native, TypeScript strict
- Expo Router for the five tabs
- Zustand for in-memory game state
- Supabase Auth + Postgres (RLS) for the save
- Zod at the persistence and catalog boundary
- React Native Reanimated and Gesture Handler
- TanStack Query is not used. Repositories write to Supabase; stores are the cache.

## Layout

```
app/                     Expo Router screens only. Keep them thin.
src/components/ui        Reusable visual primitives
src/components/navigation
src/features/<feature>   Screen composition for one tab
src/domain               Types, catalogs, and pure game rules
src/data                 Supabase client and repositories
src/game                 Bootstrap and commands that commit a rule
src/i18n                 Language detection and persistence
src/locales              English and Vietnamese catalogs
src/stores               Zustand stores
src/theme                Colors, type, spacing
src/lib                  Small shared helpers
docs/                    Product, rules, and architecture
```

Import application code with the `@/` alias, which maps to `src/`.

## Rules that keep the game honest

- Do not calculate experience, levels, rewards, stats, skills, or achievements inside a screen.
- Domain services in `src/domain/services` are pure. They do not read the database or stores.
- Screens read Zustand. They do not call Supabase or repositories directly.
- A change to the save goes through a command in `src/game/commands`. The command calls a domain service, writes in one transaction, then updates the stores. `completeQuest` is the pattern.
- Parse rows and catalogs with the Zod schemas in `src/domain/schemas.ts` before they become domain objects.
- Do not use `any`. Prefer a named type or a narrow `unknown` at a boundary.
- Do not add a product behavior that is not in `docs/PRODUCT_SPEC.md` and `docs/GAME_RULES.md`. Change those documents in the same change as the rule.
- Numeric rules live in `src/domain/rules.ts`. The tables in `docs/GAME_RULES.md` must match that file.
- SQLite `CHECK` lists in `src/data/db/sql.ts` must match the unions in `src/domain/types.ts`.

## State and the save

There is one local player. An empty database starts onboarding. Confirming it writes the only character. A save that already exists, including the original Adventurer, stays and opens on Home. Zustand is hydrated from SQLite during `bootstrapGame` and is not a second source of truth. If a command fails, the stores stay as they were. The next launch reads the database again.

User-facing sentences live in `src/locales`. Ids, enums, and stored values stay untranslated.

## Interface

The visual language is dark fantasy: charcoal surfaces, warm gold, and Be Vietnam Pro for titles and body text (full Vietnamese glyph coverage). Use the tokens in `src/theme`. Keep radius small, motion short, and panels quiet. Do not turn the app into a generic light dashboard.

Primitives live in `src/components/ui`. Compose them in features instead of restyling one screen at a time.

## Checks

```bash
npm run typecheck
npx tsx scripts/check-game-rules.ts
npm start
```

`npm run web`, `npm run android`, and `npm run ios` start the same app on those targets.
