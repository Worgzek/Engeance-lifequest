# VENGEANCE Chapter 1 Boss technical handoff

## 1. Implementation Overview

The Chapter 1 finale uses the existing fifth stage, `campaign-ch1-st5`. The campaign reducer owns combat rules. Commands submit actions and publish results to Zustand. Existing Supabase repositories apply campaign progression and rewards. Stage IDs and progression order remain compatible with existing saves.

Long Nguyen owns combat logic. Quang Trung Hiếu owns Supabase schema, RLS, settlement, and demo accounts. The playbook assigns combat UI to Minh Sơn and preparation, summaries, and localization to Tuấn Dương. Confirm demo operation, Slide 33 support, and disclosure coordination where the playbook lists conflicting assignments.

## 2. Boss Combat Mechanics

The provisional Boss has 140 HP, 12 attack, and 8 defense. Phase 1 starts shielded. The shield halves Attack and Skill damage, rounded down to a minimum of 1. A surviving Boss at or below 50% HP enters phase 2 once, loses any remaining shield, and gains 5 attack. A lethal hit ends the fight before a phase transition or retaliation. Existing attacks, skill MP costs, Run behavior, and equipment bonuses remain in effect. [Gameplay rules](GAME_RULES.md#chapter-1-boss)

## 3. Special Story Items

| Provisional item ID | Source | Effect and activation requirement |
| --- | --- | --- |
| `ch1-shield-counter` | Clear stage 2 | Breaks an active shield |
| `ch1-enrage-counter` | Clear stage 4 | Removes the active enrage attack bonus for the rest of the fight |

Activation requires ownership and an unused item. A successful action spends a turn and lets the enemy respond. Ownership derives from saved campaign progress and survives attempts. The per-attempt used flag resets at battle start. Rejected actions leave HP, MP, and turn count unchanged. Entry currently allows missing items.

## 4. Combat State Machine

```mermaid
stateDiagram-v2
    state "Phase 1 · Shield active" as Shielded
    state "Phase 1 · Shield broken" as Unguarded
    state "Phase 2 · Enraged" as Enraged
    state "Phase 2 · Enrage suppressed" as Suppressed
    state "Victory or defeat · Settlement pending" as Pending
    state "Escape · No save required" as Escape
    state "Save confirmed" as Confirmed
    state "Save unconfirmed" as Unconfirmed
    [*] --> Shielded: Start eligible Chapter 1 finale
    Shielded --> Unguarded: Owned shield counter
    Shielded --> Enraged: Surviving Boss at 50% HP or less
    Unguarded --> Enraged: Surviving Boss at 50% HP or less
    Enraged --> Suppressed: Owned enrage counter
    Shielded --> Pending: Boss or player HP reaches zero
    Unguarded --> Pending: Boss or player HP reaches zero
    Enraged --> Pending: Boss or player HP reaches zero
    Suppressed --> Pending: Boss or player HP reaches zero
    Shielded --> Escape: Successful Run
    Unguarded --> Escape: Successful Run
    Enraged --> Escape: Successful Run
    Suppressed --> Escape: Successful Run
    Pending --> Confirmed: Core write sequence succeeds
    Pending --> Unconfirmed: Sequence fails
    Confirmed --> [*]
    Unconfirmed --> [*]
    Escape --> [*]
```

Slide 33 starts after eligibility checks. Successful Run bypasses settlement. Victory and defeat enter the save sequence after the command validates the current campaign stage.

## 5. Frontend Integration Contract

1. Pass `useCampaignStore.progress` to `getCampaignBossPreparation(progress)`. Render item ownership, source stages (`sourceStageIndex + 1`), `missingItemIds`, `isNext`, and `requiresStoryItems`.
2. Start combat with `startCampaignBattle()`. Read `battle.enemy.hp` and `maxHp`, `battle.boss?.phase`, and the Boss `shieldActive`, `enrage`, and `items` fields. Use `availableCampaignStoryItems(battle)` for legal item actions and `useSkillStore.equippedActiveIds` for equipped skills. Disable action input while `actionInFlight` is true.
3. Submit an action and handle the discriminated result. Animate new `battle.events` in append order, using the index as the sequence and `turn` for grouping. Hit events report actual HP removed. Player-hit events also report damage absorbed by the shield.
4. Render the result from `summary.outcome`. Stages 2 and 4 report newly earned item IDs in a confirmed victory. Show confirmed reward amounts and a distinct message for an unconfirmed save. Use the preparation, combat, result, and reload sequence for Slide 32.

| Cue | Proposed English | Proposed Vietnamese |
| --- | --- | --- |
| Shield | Shield absorbs damage | Khiên hấp thụ sát thương |
| Phase 2 | The Boss is enraged | Boss đã nổi cuồng nộ |
| Item actions | Break shield / Suppress enrage | Phá khiên / Kiềm chế cuồng nộ |
| Unconfirmed save | Save status uncertain | Chưa xác nhận được trạng thái lưu |

## 6. Command and State Interfaces

| Interface | Contract |
| --- | --- |
| `CampaignActionRequest` | `{ type: 'attack' }`, `{ type: 'run' }`, `{ type: 'skill', skillId? }`, or `{ type: 'use-item', itemId }` |
| `submitCampaignAction(request)` | Returns `CampaignActionResult`. Accepted results contain the new battle and nullable summary. Rejected results contain a reason code. |
| `performCampaignAction(action, activeSkillId?)` | Existing interface for Attack, Skill, and Run. Throws `campaign_settlement_unconfirmed` for an unconfirmed save. |
| `CampaignProgress`, `CampaignBattleState` | Saved player/chapter/stage cursor and active combat snapshot, respectively. |
| `CampaignBossState`, `CampaignStoryItemState`, `CampaignCombatEvent` | Phase, shield, and enrage state. Each item carries ownership and use state. Events describe hits, counters, transitions, and outcomes. |
| `CampaignBattleSummary` | Player and stage IDs, terminal outcome, earned item IDs, settlement state, and applicable rewards. |

The action rejection codes are `battle_over`, `battle_busy`, `battle_stale`, `campaign_stage_mismatch`, `campaign_missing`, `campaign_unavailable`, `campaign_action_invalid`, `skill_equip_invalid`, `not_enough_mp`, `story_item_invalid`, `story_item_not_owned`, `story_item_already_used`, `shield_inactive`, and `enrage_inactive`. [Type definitions](../src/domain/types.ts)

## 7. Persistence and Settlement

| Status | Meaning |
| --- | --- |
| `pending` | The write sequence is in flight. Reward amounts are unavailable. |
| `confirmed` | Core writes succeeded. Show rewards. When `refreshRequired` is true, inventory or skill synchronization may still need attention. |
| `unconfirmed` | A write failed and earlier writes may have landed. Withhold rewards and avoid replaying the action. |
| `not-required` | Escape finished with zero rewards and no save write. |

A failed settlement blocks immediate replay of the same stage in the active session. Dismissing the battle allows the save status to resolve with the battle closed. Delayed commands check the active account before publishing results.

Supabase writes are sequential. An interrupted save can leave partial rewards or an unchanged cursor. The store lock covers one running client. Hiếu owns atomic settlement, durable receipts, duplicate-reward prevention across reloads and clients, and account isolation verification.

## 8. Combat Balancing

The fixture uses level 1, base stats, no gear, each class's first active skill and roll 0.5. The strategy uses each counter when available, then Skill while MP allows, then Attack.

| Class | Actions to victory | HP remaining | Estimate at 10 s per action |
| --- | ---: | ---: | ---: |
| Warrior | 6 | 71 / 111 | 60 s |
| Mage | 7 | 34 / 87 | 70 s |
| Assassin | 6 | 42 / 87 | 60 s |
| Ranger | 7 | 34 / 87 | 70 s |

The observed action counts are deterministic fixture results. The durations are estimates based on the stated pacing assumption. Time the integrated device build from the first actionable control through the confirmed result. Record class, item usage, victory/defeat, device and elapsed time. A 6–7-action run needs roughly 9–11 seconds per action for the booth's 65-second fight segment.


| Comparison for Business | EXP | Gold | Other effects |
| --- | ---: | ---: | --- |
| Chapter 1 Boss win | 7 | 3 base | Existing 15% unowned equipment drop chance |
| Chapter 1 Boss loss | 0 | Up to −18 | Clamped to current balance |
| One Easy real-life quest | 30 | 12 | Existing base reward |
| One Normal real-life quest | 60 | 25 | Existing base reward |

Existing adventure passives can add victory gold. The Boss occupies the existing finale slot and inherits its reward, loot and defeat-loss configuration. Real-life quest reward tables are preserved.

## 9. Test Results

| Check | Observed result |
| --- | --- |
| TypeScript | Passed `npm run typecheck`. |
| Game rules | Passed the existing gameplay harness, including ownership, entry policy, shield and enrage, invalid and repeated actions, insufficient MP, terminal outcomes, chapter rollover, gear, and reward regressions. |
| Deterministic Boss fixtures | 24 wins across four classes, rolls of 0, 0.5, and 0.999, and bare or Travel Cloak loadouts. Wins took 6–8 actions. Both counters were used and phase 2 occurred once per fight. Unequipping restored the original combat stats. |
| Command integration | Passed `node scripts/check-campaign-commands.mjs` on Node 26 with stubbed repositories and auth. Coverage included lock contention, read failure and retry, partial writes, refresh errors, dismissal, account changes, and repeated terminal actions. The full Chapter 1 playthrough reached Chapter 2 in 15 actions after earning and using both counters. |
| Offline Expo web export | Passed. |

These results are from local checks. Live Supabase, re-login, device play, and runtime EN/VI are pending.

## 10. Known Limitations

- The current battle screen still needs item controls, Boss state and event feedback, earned-item summaries, and EN/VI integration.
- Under normal progression, both counters are earned before the finale. Missing-item combat is covered by fixtures.
- The in-memory settlement status cannot establish which writes landed after a restart. Server verification is pending.

## 11. Remaining Integration Tasks

- Frontend owners should wire preparation, item actions, phase feedback, and localized victory, defeat, escape, and settlement messages.
- Confirm item names and grant stages, entry and consumption policy, stats and thresholds, and existing-save treatment if stage placement changes.
- Hiếu should verify account isolation, item ownership and progress after re-login, and duplicate-reward prevention in an authorized isolated Supabase environment.
- Rehearse the integrated flow on the demo device. Record class, item usage, outcome, and the elapsed time from the first actionable control to the result. Playbook v5 lists submission on Dec 5 at 12:00 GMT+7 and judging on Dec 6. The booth allocates 65 seconds of its three-minute demo to the battle, with reload evidence afterward. Confirm the submission form with the organizers.
- Consolidate the [third-party inventory](../THIRD_PARTY.md) for Slide 42.
