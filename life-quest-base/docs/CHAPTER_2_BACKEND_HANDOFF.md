# Chapter 2 backend handoff

Development branch `feature/backend-chapter2` starts from the integrated Chapter 1 commit
`773b3eae56d90275ab40c2e5a6ccff50269c153c`. The team confirmed the Chapter 2 gameplay proposal.

## Chapter 1 integration changes

- The 14 commits after `9e3a187` leave the domain reducer, commands, stores, and Supabase repositories intact.
  Minh Sơn's integration uses the real command and the same reducer for local replay. The battle screen
  slices the append-only event array to sequence impacts, counterattacks, and deaths. The arena switches
  maps and sprite sets with enrage and restores the original visuals when it is suppressed.
- Tuấn Dương added the preparation card, gate preview, localized victory and defeat, and EN/VI copy.
  The presentation still assumes five stages, Ashwood relics, Cultist sprites, and the shield/enrage
  phase cues. Local replay and demo pickups are separate from account settlement.
- Chapter 2 uses chapter-aware catalog and preparation lookups, the shared turn and settlement commands,
  and the existing account cursor. Chapter 1's default preparation call and event semantics still work.

## Frontend contract

| Surface | Read or action |
| --- | --- |
| Road and arena | Resolve `findCampaignStage(battle.chapterIndex, battle.stageIndex)`. Keep `stageId` as the encounter identity and read `enemy.nameKey` for its label. For Chapter 2 use `mapKey` (`desert` on stages 1–9 and `ancient_temple` on stage 10) and `encounterKey` (`mummy`, `scorpion`, `elite_scorpion`, `temple_guardian_mummy`, `temple_boss`) to select assets. |
| Preparation | Resolve `findCampaignBossStage(chapterIndex)` and pass the Boss stage to `getCampaignBossPreparation(progress, stage)`. Use `isNext` and `missingRequiredItemIds` for entry. `missingItemIds` also includes optional counters. The command validates the Golden Key and uses `boss_items_required` if it is missing. |
| Items | Stage 5 grants `ch2-leather-pouch` (`cleanse-poison`). Send it through `submitCampaignAction({ type: 'use-item', itemId })` when `availableCampaignStoryItems(battle)` includes it. It spends a turn and its charge resets each attempt. Localize `poison_inactive` for a rejected use without active Poison. Stage 9 grants `ch2-golden-key` (`unlock-entry`). Show its ownership at the gate and omit it from combat controls. Stage indices are zero-based in code. |
| Combat | Narrow `battle.boss?.mechanic === 'poison-quicksand'` to render `phase`, `poison`, `quicksand`, and `phaseCounterattacks`. Process appended events in array order. The payloads and VFX IDs below are backend identifiers for the frontend asset registry. `player-hit.shieldAbsorbed` stays specific to the Chapter 1 shield. |
| Results | Read confirmed `summary.earnedStoryItemIds` and resolve their definitions with `getCampaignStageStoryItems(stage)`. Continue to honor pending, unconfirmed, confirmed, and flee settlement responses. Local practice must stay separate from account rewards. |

| Event | Payload in addition to `type` and `turn` |
| --- | --- |
| `poison-applied` | `poison: { damagePerTurn, turnsRemaining }`, `vfx: 'venom_droplet'` |
| `poison-tick` | `damage` as actual HP lost and `turnsRemaining` after the tick |
| `poison-cleansed` | `itemId` of the Leather Pouch |
| `quicksand-applied` | `quicksand: { skillPenaltyPercent }`, `vfx: 'quicksand_pool'` |
| `quicksand-consumed` | `damagePrevented` before HP clamping |

At 90 HP or less, a surviving Boss enters phase 2. Its immediate retaliation is the first
counterattack of phase 2. A surviving player is Poisoned after every third phase 1 retaliation.
Poison ticks before retaliation on the next two continuing turns, including failed Runs.
An antidote clears Poison before that turn's tick. Existing Poison can finish ticking across
the phase change. A killing blow or successful Run ends combat immediately. Quicksand applies
or refreshes one charge every second phase 2 retaliation that the player survives. It persists through Normal Attacks
and rejected Skills. A valid Skill uses the charge, applying 75% of rolled damage rounded down
with a minimum of 1. A later retaliation can apply it again on schedule.

## Team integration

- **Minh Sơn and Tuấn Dương** — Register the Chapter 2 sprites, maps, `venom_droplet` and
  `quicksand_pool`. The current arena uses Chapter 1 art and HUD cues as fallback presentation.
  It skips the Chapter 1 Boss gate for the Temple Boss, labels the pouch and key from Chapter 2
  item definitions, and omits the key from combat controls. Wire the dedicated preparation,
  status feedback (including lethal Poison ticks), and Chapter 2 replay. EN/VI chapter, enemy, and
  item names are already defined.
- **Hiếu** — Verify with an isolated account that older saves retain chapter and stage positions,
  clearing stages 5 and 9 retains each unlock after reload, and the Boss advances to Chapter 3.
  Saves already past a source stage inherit its grant. Guard against presenting unconfirmed settlement
  as a win. The local action lock and progress checks prevent duplicate submission in one active
  store. The sequential Supabase writes can still leave partial saves, and the current
  retry guard cannot protect across reloads or independent clients.

Ordinary Chapter 2 enemies use 74–120 HP, 13–18 ATK, and 7–10 DEF. In the fixed-roll Warrior
command playthrough they took 2–4 actions and the 180 HP Boss took 6. Three fixed-roll samples
cleared the chapter for all four level 1 classes with a Worn Blade and Travel Cloak. An ungeared
level 1 Assassin lost all three sampled Boss fights with the starter Skill and greedy action
selection. These are deterministic fixtures for tuning and demo setup.

From `life-quest-base`, run `npm run typecheck`, `node scripts/check-campaign-commands.mjs`, and
`npx tsx scripts/check-game-rules.ts`. The command harness was verified with Node.js 26.14.0.
