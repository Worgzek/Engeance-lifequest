# Chapter 3 backend handoff

The Swamp has 15 stages. Defeating Pip, the Frog Emperor, and saving the result opens Chapter 4 and The Borrowed Crown. The shared reward formulas give 10–13 EXP, 5–7 base gold, and a 21% chance of eligible equipment. Defeat costs up to 26–40 gold, depending on stage and balance.

## Encounters

Stage numbers are one-based. `stageIndex` is zero-based and stage IDs remain `campaign-ch3-st1` through `campaign-ch3-st15`. The existing Chapter 3 catalog ID is still `campaign-ironvale`.

| Stages | Encounter key | Map key | HP / ATK / DEF in order |
| --- | --- | --- | --- |
| 1–4 | `frogfolk` | `swamp` | 98/15/8, 104/15/8, 110/16/8, 116/16/9 |
| 5 | `tree_mini_boss` | `swamp` | 140/18/10 |
| 6–9 | `frogfolk` | `swamp` | 120/16/9, 124/17/9, 128/17/9, 132/17/10 |
| 10 | `tree_mini_boss` | `swamp` | 160/19/11 |
| 11–14 | `strong_frogfolk` | `swamp` | 144/18/10, 148/18/10, 152/19/11, 156/19/11 |
| 15 | `frog_emperor` | `swamp_boss_arena` | 220/20/12 |

The trees use ordinary turn rules. Only Pip has a Boss config and phases.

## Frog Emperor and Swamp Charm

- Phase 1 refreshes one Slime charge every second counterattack the player survives. The next valid normal Attack deals 75% of its rolled damage, rounded down to at least 1. Skills, Run, and rejected actions leave the charge in place.
- At 110 HP or less, a surviving Pip transforms and clears Slime. The immediate retaliation is phase 2 counterattack one. Every third counterattack the player survives applies Poison, which deals 4 HP before retaliation on each of the next two continuing turns, including failed Runs. A lethal tick ends the fight before retaliation. A killing blow or successful Run ends it before the tick.
- Stage 10 grants `ch3-swamp-charm` from saved progress, including older saves. It clears active Poison before the tick, spends one turn, and refreshes on retry. It is optional for entry. The archive leaves the item unnamed, so the localized name is Swamp Charm / Bùa Đầm Lầy.

## Frontend contract

- **Arena and HUD.** Read the stage with `findCampaignStage(battle.chapterIndex, battle.stageIndex)`. Select assets with `encounterKey`, `mapKey`, phase, and new events. The HUD receives `poisonTurns` and `slimePenalty`. Play the transform on `phase-changed` before retaliation. Process events in array order and use each event’s `turn` for grouping.
- **Preparation and items.** Use `getCampaignBossPreparation(progress, findCampaignBossStage(3)!)` with the active account’s confirmed progress. It returns `stageId`, `isNext`, `requiresStoryItems`, `missingItemIds`, `requiredItemIds`, `missingRequiredItemIds`, and `items`. Use `availableCampaignStoryItems(battle)` for button eligibility and `submitCampaignAction({ type: 'use-item', itemId: 'ch3-swamp-charm' })`. Rejections include `poison_inactive`, `story_item_not_owned`, `story_item_already_used`, and `story_item_invalid`.
- **Result.** `summary.earnedStoryItemIds` contains the Charm ID on confirmed stage 10 victory. Read `summary.settlement === 'confirmed'`, matching `playerId` and `stageId`, before showing earned rewards or a new fragment. The campaign store publishes confirmed progress and the summary together.
- **Practice.** `createDemoBattleState` and `resolveCampaignAction` use the same combat rules. Practice can pick up its own stage 10 Charm, or use `ownedIdsFromUnlockedStages(cap, 3)` for a replay starting past that clear. `cap` is the number of stages already cleared. Practice can also start Pip without the Charm. All practice ownership stays local to the replay.

### State and events

Chapter 3 Boss state narrows on `boss.mechanic === 'slime-poison'`. It has `phase: 1 | 2`, `phaseCounterattacks: number`, `slime: { attackPenaltyPercent: number } | null`, `poison: { damagePerTurn: number, turnsRemaining: number } | null`, `shieldActive: false`, `enrage: 'inactive'`, and `items` entries with `id`, `sourceStageIndex`, `effect`, `owned`, and `used`. The Charm’s source index is `9` and its effect is `'cleanse-poison'`. The state’s `config` carries `phaseChangeHpPercent: 50`, `slime: { everyCounterattacks: 2, attackPenaltyPercent: 25 }`, `poison: { everyCounterattacks: 3, damagePerTurn: 4, durationTurns: 2 }`, and `storyItems`.

| `type` | Fields in addition to `type` and `turn: number` |
| --- | --- |
| `slime-applied` | `slime: { attackPenaltyPercent: 25 }`, `vfx: 'slime_ball'`, `lingeringVfx: 'slime_puddle'` |
| `slime-consumed` | `damagePrevented: number` |
| `slime-cleared` | `cause: 'phase-change'` |
| `phase-changed` | `phase: 2` |
| `poison-applied` | `poison: { damagePerTurn: 4, turnsRemaining: 2 }`, `vfx: 'poison_gem'` (Chapter 2 keeps `'venom_droplet'`) |
| `poison-tick` | `damage: number` capped at current HP, `turnsRemaining: number` after the tick |
| `story-item-used` | `itemId: 'ch3-swamp-charm'`, `effect: 'cleanse-poison'` for the Charm |
| `poison-cleansed` | `itemId: 'ch3-swamp-charm'` for the Charm |
| `player-hit` | `skillId: string \| null`, `damage: number`, `shieldAbsorbed: 0` in Chapter 3 |
| `enemy-hit` | `damage: number` |
| `battle-start`, `run-failed` | No additional fields |
| `battle-ended` | `outcome: 'victory' \| 'defeat' \| 'fled'` |

`slime-consumed` precedes its `player-hit`. The threshold hit emits `player-hit` → `phase-changed` → optional `slime-cleared` → `enemy-hit`. Slime and Poison application follow `enemy-hit` and require survival. A normal poisoned turn emits its player event, then `poison-tick`, then either retaliation or `battle-ended`. The Charm emits `story-item-used` → `poison-cleansed` → retaliation. Remove the puddle on Slime consumption, phase clear, or battle end.

### Verified archive mappings

Paths are relative to `hackathon/` in the supplied ZIP. Chapters 1–3 fragment art is already tracked under `assets/painted/` and matches the archived PNGs byte for byte.

| Use | File or sprite folder |
| --- | --- |
| Road and stages 1–14 | `chapter_3/map/Chapter map 15 battles.png`, `map_level_01.png`–`map_level_14.png` in the same directory |
| Swamp battlefield and Boss arena | `chapter_3/map/swamp_ground_clean.png` and `chapter_3/map/boss_background.png` |
| Both Frogfolk variants | `chapter_3/characters/mini_monster/` with `idle`, `hop`, `dart_blow`, `dart_shoot`, `dart_hit/dart_hit_01.png`, `hurt`, and `death` |
| Tree mini-boss and drop art | `chapter_3/characters/mini_boss/` with `idle`, `walk`, `club_slam`, `root_snare`, `hurt`, `death`, and four `item_drop/item_drop_0N.png` frames or variants. The archive does not label a Charm sprite. |
| Pip phase 1 | `chapter_3/characters/toad_king_sprites/phase1/` with `idle`, `jump`, `tongue_lash`, and `spit_slime/spit_slime_01.png` |
| Transformation | `chapter_3/characters/toad_king_sprites/transition/transform/transform_01.png`–`transform_05.png` |
| Pip phase 2 | `chapter_3/characters/toad_king_sprites/phase2/` with `idle`, `vine_whip/vine_whip_01.png`, `spores/spores_01.png`, and `death_explosion/death_explosion_01.png` |
| Pip effects | `chapter_3/characters/toad_king_sprites/effects/` with `slime_ball/slime_ball_01.png`, `slime_puddle/slime_puddle_01.png`, and `poison_gem/poison_gem_01.png` |

The arena uses fallback art. Wire these assets into the road, arena, HUD, preparation, and results. Pair `slime-applied` with `spit_slime` and `poison-applied` with `spores`.

## Story fragments

`getCampaignStoryProgress(progress)` returns `{ fragments, artwork }` for the signed-in account. The saved cursor must be past the Boss, so legacy saves inherit their clears. Practice and pending or failed settlement grant nothing. The story and art come from `painted/story_behind_3_boss.txt` and the companion PNGs.

| Boss | Fragment title | Fragment ID | Locale key suffix | Piece | Composite after clear |
| --- | --- | --- | --- | --- | --- |
| None cleared | | | | | `unfinished.png` |
| Garron | The Keeper of the Keys | `the-keeper-of-the-keys` | `f1` | `boss_1.png` | `after_boss_1.png` |
| Zahir | The One Who Traded a Name | `the-one-who-traded-a-name` | `f2` | `boss_2.png` | `after_boss_1_2.png` |
| Pip | The Borrowed Crown | `the-borrowed-crown` | `f3` | `boss_3.png` | `after_boss_1_2_3.png` |

The catalog exposes a full `localeKey` under `campaign.painting.fragments` for the title, Boss, story, last words, and trace. Chapters 4 and 5 have placeholder gallery slots.

## Verification and balance

- The `751f8b1` baseline passed typecheck, campaign command checks, game rules, and offline Expo Web export. Post-change comparison matched 1,080 full Chapter 1–2 turn traces and 180 reward plans, plus the stage configs, Boss preparation, and next cursors.
- The campaign commands cleared all 15 stages with a level 2 Warrior at roll 0.5. Ordinary fights took 3–4 actions, each tree took 4, and Pip took 8 including the Charm use. The confirmed win advanced to Chapter 4.
- Fixtures covered status and phase ordering, Charm eligibility and retry, all outcomes, old saves, overlapping reloads, practice, account switches, and pending or failed settlement. Typecheck, game rules, offline Expo Web export, and `git diff --check` passed.

Balance fixtures use Worn Blade (+1 STR), Travel Cloak (+1 VIT), a rank-1 equipped class skill, and no passive bonuses. Level 1 starts at base stats plus the class bonus. Level 2 puts all three earned attribute points into VIT. Each stage starts at full HP and MP. The fixture uses skills when Slime is active, once phase 2 starts, or when the enemy has 40 HP or less. Ordinary and tree encounters use skills while MP allows. The balance policy does not spend a turn on the Charm. The separate command playthrough exercises it.

The table shows actions / HP left across fixed rolls 0, 0.5 and 0.999. All 336 pre-finale encounters were wins. The three Boss cells give exact outcomes in roll order. `W` means win and `L` means loss.

| Class | Level | Ordinary | Stage 5 | Stage 10 | Pip at 0 | Pip at 0.5 | Pip at 0.999 |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| Warrior | 1 | 3–4 / 74–105 | 4 / 77–89 | 4–5 / 74–80 | 8 / 31 W | 7 / 35 W | 7 / 23 W |
| Mage | 1 | 3–5 / 43–77 | 4 / 47–59 | 4–5 / 35–44 | 7 / 0 L | 6 / 0 L | 6 / 0 L |
| Assassin | 1 | 3–6 / 15–71 | 5–6 / 35–43 | 6–7 / 15–25 | 8 / 0 L | 7 / 0 L | 6 / 0 L |
| Ranger | 1 | 3–5 / 31–79 | 4–5 / 50–56 | 5 / 31–47 | 8 / 0 L | 7 / 0 L | 6 / 0 L |
| Warrior | 2 | 3–4 / 106–136 | 4 / 109–121 | 4–5 / 106–112 | 8 / 67 W | 7 / 70 W | 7 / 58 W |
| Mage | 2 | 3–5 / 79–110 | 4 / 82–94 | 4–5 / 72–80 | 8 / 40 W | 7 / 40 W | 7 / 28 W |
| Assassin | 2 | 3–6 / 49–103 | 5–6 / 68–76 | 6–7 / 49–59 | 10 / 8 W | 9 / 8 W | 8 / 8 W |
| Ranger | 2 | 3–5 / 64–110 | 4–5 / 82–88 | 5 / 64–80 | 9 / 24 W | 8 / 26 W | 8 / 8 W |

The level 2 results support retaining 220 HP, 20 ATK and 12 DEF. The Assassin had the narrowest margin with this loadout. The 1–3 minute target still needs timed play with the final animations.

## Settlement follow-up for Hiếu

The existing Supabase schema and RLS policies are used as-is. Repository writes are sequential. A failure can leave gold, experience, or loot written before progress is saved. The action lock and unconfirmed retry guard protect one running store. Separate clients can still race or repeat payouts, and the cursor has no battle-attempt receipt to distinguish a failed save from a committed write whose acknowledgement was lost. A later successful read of an advanced persisted cursor is treated as confirmed progress.

Use isolated accounts to verify RLS, older saves, relaunch after stage 10 and 15, and failed or lost acknowledgements. A server-side atomic settlement with an idempotency receipt would address partial and duplicate payouts. Development checks used local repository fixtures and offline builds.
