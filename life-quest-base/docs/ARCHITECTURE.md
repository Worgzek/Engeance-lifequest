# LifeQuest architecture

The save is per account in Supabase (Auth + Postgres + RLS). Zustand is the copy the screens read. Domain services decide what a legal change is, and they do not touch either store.

```text
Screen
  reads Zustand

Command
  reads repositories
  calls a pure domain service
  writes repositories (cloud)
  then updates Zustand

Bootstrap
  requires a signed-in session
  loads the player for auth.uid()
  hydrates stores when a completed save exists
  otherwise leaves the app on onboarding
```

## Layers

| Path | Responsibility |
| --- | --- |
| `app/` | Route files. Each tab re-exports a feature screen. |
| `src/features/` | Screen layout for Home, Quests, Story campaign, Character, Rewards, Progress, auth, onboarding, and settings. |
| `src/components/` | Shared UI, the mobile tab bar, and the desktop sidebar. No game rules. |
| `src/locales/` | English and Vietnamese copy. Screens use these keys. |
| `src/i18n/` | i18next setup and the saved language. |
| `src/layout/` | Breakpoints: mobile (&lt;768), tablet, desktop (≥1100). |
| `src/domain/types.ts` | Entities and the closed sets of ids. |
| `src/domain/schemas.ts` | Zod schemas for those entities. |
| `src/domain/catalog/` | Classes, skills, campaign stages, achievements, and the equipment catalog. |
| `src/domain/services/` | Level, rewards, quests, combat, stats, skills, equipment, and achievements. |
| `src/data/supabase/` | Supabase JS client and auth helpers. |
| `src/data/repositories/` | Read and write one table group (including campaign progress). |
| `src/game/bootstrap.ts` | Startup after sign-in. |
| `src/game/commands/` | Write paths: quests, character, shop, skill tree, campaign battle. |
| `src/game/skills/` | Adventure skill unlock sync after level gains. |
| `src/stores/` | Player, quests, inventory, skills, campaign, achievements, session, auth, notices. |
| `src/theme/` | Visual tokens and font loading. |

## Persistence

Postgres tables mirror the former local schema, with `player_id` / `id` = `auth.uid()` and RLS so each account only sees its rows. The shared `items` catalog is readable by every signed-in user. Repositories use `@supabase/supabase-js`; they map snake_case rows into camelCase objects and parse them with Zod.

Catalogs for classes, skills, achievements, system quests, and equipment remain in code. Display names live in the locale files.

`createCharacter` inserts the player row with `id = auth.uid()` and refuses to run when that row already exists. Local SQLite saves are not migrated.

## Consistency

`bootstrapGame` is safe to call more than once after reset. A failed attempt can be retried. Commands still group writes in a sequential block; atomic multi-table Postgres RPCs can replace that later if needed.

Screens may call `experienceToAdvance`, `getEffectiveStats`, `attributeBreakdown`, and `isSkillAvailable` to display a rule. They must not reimplement it.

## Navigation and presentation

Expo Router owns the routes. The root layout loads fonts, restores the auth session, shows sign-in when needed, runs bootstrap, then mounts the stack. Below 768px the destinations use the bottom tab bar. From 768px a left sidebar stays visible.

Copy goes through i18next. Language is stored in the per-account `settings` table after the character exists.

## Why there is no query library

The working set is one save, already in memory after startup. Commands update the stores when they finish writing, which keeps the screen and the cloud save on the same result.
