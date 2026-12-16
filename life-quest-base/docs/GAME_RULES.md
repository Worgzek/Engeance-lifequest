# LifeQuest game rules

The functions in `src/domain/services` implement this document. Constants live in `src/domain/rules.ts`. If a number changes, change both.

## A new save

A first launch with an empty database opens onboarding. Confirming a character creates one player and one character.

- The name, avatar, and class come from onboarding
- Level 1, 0 experience, 0 unspent attribute points
- Each attribute starts at 5
- 0 gold, and 0 gold earned
- Empty quest log, inventory, and equipment slots
- The class starting skill is recorded
- Onboarding is marked complete

A save created before onboarding keeps its Adventurer record. Migration marks that save complete so it opens on Home. It has no class and no avatar.

## Experience and levels

Experience required to leave the current level:

```text
round(100 × level ^ 1.5)
```

| Current level | Experience to advance |
| --- | ---: |
| 1 | 100 |
| 2 | 283 |
| 3 | 520 |
| 4 | 800 |
| 5 | 1118 |

Experience is spent one level at a time. Leftover experience carries into the new level. One grant can cross several levels. Each level gained adds 3 unspent attribute points, so two levels add 6 and three levels add 9. Points are not assigned automatically, and they stay unspent until the player allocates them. A save keeps the level, experience, and unspent points it already has. This grant applies to levels gained from now on. It does not add points for levels the character already passed. A single grant stops if it would gain more than 100 levels.

## Attributes

Stored attributes are the starting value plus points the player has spent. Effective attributes, which the character screen shows, are:

```text
base 5
+ grown points spent on that attribute
+ 3 for each of the class's two primary attributes
+ the sum of that attribute on equipped items
```

The stored number is the base plus the grown points. The class bonus and item bonuses are not written back onto the stored attributes. Equipping or unequipping does not change unspent points or the stored attributes.

| Class | Primary attributes | Level 1 skill |
| --- | --- | --- |
| Warrior | Strength, Vitality | Iron Will |
| Mage | Intelligence, Wisdom | Scholar's Mind |
| Assassin | Agility, Strength | Focused Mind |
| Ranger | Agility, Wisdom | Explorer's Instinct |

A character with no class, or with an older class id that is no longer offered, receives no primary bonus. Older ids `rogue` and `cleric` still load.

One unspent point raises one stored attribute by 1. A confirmation may spend several points, on one attribute or across attributes. The total must be a positive whole number no greater than the unspent points. A stored attribute has no maximum. The class bonus is not stored and is not spent. Spent points are not returned. Every class can raise every attribute.

A class does not limit which quests a character can take. Some system quests name a class they suggest. That suggestion does not hide the quest, and it does not change the reward.

## Skills

Each offered class has three passive skills. The level 1 skill is written into the save at creation. The level 5 skill and the level 10 skill are written when the character reaches those levels, including when one experience grant crosses both. A skill already stored is not written again. A save that is missing the skills its level already earned receives only those missing rows. Level, experience, attributes, and unspent points are left as they are.

The stored ids of the original level 1 skills stay `discipline`, `insight`, `veil`, and `trail`. Their displayed names are the names below.

| Class | Level 1 | Level 5 | Level 10 |
| --- | --- | --- | --- |
| Warrior | Iron Will | Endurance | Unbreakable |
| Mage | Scholar's Mind | Deep Understanding | Arcane Insight |
| Assassin | Focused Mind | Silent Momentum | Perfect Execution |
| Ranger | Explorer's Instinct | Adaptability | Pathfinder |

A skill does not change attributes and does not change the gold reward. When a completed quest matches an unlocked skill, that skill adds 10% of the quest's base experience, rounded to the nearest whole number. Each matching skill adds its own share to the base. The shares are not applied on top of each other. The quest keeps its base reward. The completion row stores the base experience, each skill share, the bonus total, and the experience actually granted. That granted total is the base plus the bonus. Later edits to the quest, and skills unlocked later, leave that row as it was written. A completion saved before the breakdown existed keeps its awarded experience as the base and records a bonus of zero.

| Skill | Matches |
| --- | --- |
| Iron Will | Fitness |
| Endurance | Health, fitness |
| Unbreakable | A daily quest, when a daily quest was completed on the previous local day |
| Scholar's Mind | Learning |
| Deep Understanding | Learning |
| Arcane Insight | Main quests |
| Focused Mind | Work, mindfulness |
| Silent Momentum | A daily quest, when another daily quest was already completed today |
| Perfect Execution | Hard, epic, and legendary quests |
| Explorer's Instinct | Exploration |
| Adaptability | Creative, social |
| Pathfinder | Weekly quests |

Exploration matches Explorer's Instinct. Home matches no skill. A new custom quest starts in Home until the player chooses another category. The side quest Explore a new place uses Exploration. A quest already saved keeps the category it has. A quest that matches nothing receives its base experience only. An archived quest cannot be completed, so no skill applies. Completing a main quest and completing one of its side quests are two completions. Each is rewarded once.

A class does not open another class's skills. There is no class change and no skill point.

## Quests

A quest is a main quest, a side quest, a daily quest, or a weekly quest. It also has one category and one difficulty. Creating or editing a quest copies the reward below onto the quest. Later changes to this table do not rewrite rewards already stored on a quest or on a completed occurrence.

| Difficulty | Experience | Gold |
| --- | --- | ---: |
| Trivial | 15 | 5 |
| Easy | 30 | 12 |
| Normal | 60 | 25 |
| Hard | 110 | 50 |
| Epic | 200 | 100 |
| Legendary | 360 | 200 |

A title is required. The description may be empty. A due date, when set, is a real calendar date `YYYY-MM-DD`. Rewards are the experience and gold from the difficulty. They are never negative. A new custom quest starts in the Home category. The player can choose another category before saving. Home is the neutral category: no passive skill matches it.

Main quests can contain side quests. A side quest has one parent or none. A main quest cannot be nested inside another quest. Required side quests must be completed before the parent can be completed. Optional side quests do not block it. A main quest with no side quests can be completed directly. Progress is the share of required side quests that are complete. Completing the parent grants its own reward once.

The game also keeps a catalog of system quests. A new character receives the first chapter of the main story. Its first required deed and its optional deeds are created with the chapter. Each later required deed is created when the previous required deed is completed. Optional deeds never block the chapter. The chapter itself can be completed only after every required deed is complete, and that completion opens the next chapter. The story has three chapters. Opening the log again does not create a second copy of a deed that is already saved.

Each local day the log receives exactly three system daily quests, and each Monday-to-Sunday week receives exactly three system weekly quests. The choice is fixed for that date or week: it is a rotation of the catalog, not a fresh random draw. Opening the app again does not add more and does not change the set. A system daily or weekly that is not in the current set is archived until the rotation selects it again. Completing one still uses the same occurrence and reward rules. The next day or week selects again.

Side quests on the quest board wait until the player accepts one. Accepting adds an active side quest and grants nothing. The same board quest cannot be accepted again, including after it is completed. Custom quests stay in the log beside the system quests. A system quest cannot be edited, archived by hand, or deleted.

Daily and weekly quests keep one definition and one occurrence per period. A daily period key is `day:YYYY-MM-DD` from the device's local calendar. A weekly period key is `week:YYYY-MM-DD`, and that date is the Monday opening the Monday–Sunday week. The keys do not depend on language or on UTC. Opening the log again in the same period does not create another occurrence. Completing an occurrence leaves the definition active, so the next period can be completed too. Each occurrence grants the reward stored on that occurrence, once.

## Completion

An active, unarchived quest can be completed when its rules allow it. A daily or weekly quest completes its current occurrence. Completion:

- Marks the one-time quest, or the occurrence, completed and stores the time
- Writes one completion record with the experience and gold from that quest or occurrence
- Adds the gold to gold on hand and to lifetime gold earned
- Applies the experience, including any level gains
- Opens any achievement milestones the new totals satisfy, then grants each new milestone's gold and experience once

The completion record, the balance, the quest status, and any milestones opened by that completion are one transaction. A second attempt finds the quest or occurrence already complete, or hits the unique completion row, and rolls the transaction back. No partial reward remains. Each completion record counts toward quest achievements, including each daily or weekly occurrence. The count uses the quest type and category stored on the completion. Editing the quest later does not change that record or a milestone that already opened.

Achievement experience is applied after the quest reward and can level the character. It does not open further milestones in the same transaction. Dismissing the reward notice does not grant the quest reward or the milestone reward again.

## Achievements

Achievements are a catalog of milestones. Each milestone has a stable id, a requirement, and a gold and experience reward. Opening a milestone stores that reward. A later catalog edit does not change a reward already stored, and an opened milestone stays open. The first milestone of an achievement does not block the later ones. One event can open several milestones, in catalog order, and each reward is granted once.

Quest milestones read completion records. Category and exploration milestones read the category stored at completion. Daily and weekly streaks use the same local period keys as quest occurrences. Several completions in one day or week count once toward that streak. A missed day or week ends the current streak and does not lock a milestone that already opened. Side and main quests do not advance a streak. Attribute milestones count points spent, not unspent points. Skill milestones count unlocked passive skills for the character. Each offered class has three passives, so Skilled Adventurer opens at 1, 2, and 3 skills. Collection milestones count distinct owned catalog items, and equipped milestones count occupied slots. Unequipping can lower the current slot count and cannot lock an opened milestone.

Version 7 copies older unlock rows onto the matching milestones with a stored reward of zero. It does not pay those rows again, and it does not open milestones that were not already recorded.

Archiving hides an active quest from the log and keeps the row. A completed one-time quest stays in history. An active quest can be deleted only when it has no completion records and no sub quests.

## Equipment

Three slots: weapon, armor, and accessory. A slot holds one item or nothing. An item equips only in its own slot. Equipping into a filled slot replaces the previous item, and that previous item stays owned. Unequipping clears the slot and leaves the item owned. An item the character does not own cannot be equipped. One item cannot fill two slots. The same catalog piece can be owned once. Empty slots add nothing.

The shop sells twelve fixed pieces. A purchase checks the catalog, rejects a second copy, and rejects a price the gold on hand cannot cover. It then subtracts that price from gold on hand and adds the item, in one transaction. Lifetime gold earned does not change. A failed purchase leaves the gold and the inventory as they were. Buying does not equip the item. Epic and legendary are rarities the model can show. This catalog does not sell them.

| Piece | Slot | Rarity | Bonus | Price |
| --- | --- | --- | --- | ---: |
| Worn Blade | Weapon | Common | +1 STR | 45 |
| Hunting Bow | Weapon | Uncommon | +2 AGI | 110 |
| Oak Staff | Weapon | Uncommon | +1 INT, +1 WIS | 110 |
| Wayfarer Spear | Weapon | Rare | +1 STR, +2 AGI, +1 VIT | 200 |
| Travel Cloak | Armor | Common | +1 VIT | 45 |
| Leather Jerkin | Armor | Uncommon | +1 AGI, +1 VIT | 110 |
| Scholar Robe | Armor | Rare | +2 INT, +1 WIS | 200 |
| Pathfinder Coat | Armor | Rare | +1 AGI, +2 VIT | 200 |
| Copper Band | Accessory | Common | +1 WIS | 45 |
| Focus Charm | Accessory | Uncommon | +2 INT | 110 |
| Swift Band | Accessory | Uncommon | +1 AGI, +1 WIS | 110 |
| Heartwood Locket | Accessory | Rare | +1 VIT, +2 WIS, +1 STR | 200 |

A new save starts with empty inventory and empty slots. Opening the app does not grant a piece. Quest rewards are unchanged.

## Achievements

Achievements open once, when the save first meets the mark. Lifetime gold earned is the mark for gold, so holding less gold later does not close it.

| Achievement | Opens when |
| --- | --- |
| First Steps | 1 quest completed |
| Seasoned | 10 quests completed |
| Rising | Level 5 |
| Proven | Level 10 |
| Skilled Adventurer | 1 / 2 / 3 passive skills unlocked |
| Coinpurse | 100 gold earned |

## Campaign story combat

The Story tab is a separate loop from IRL Main Story quests. It has five chapters with 5, 10, 15, 15, and 15 stages. Stages clear in order. A saved chapter clear opens the next chapter. Practice clears apply only to the current practice run.

Each battle is turn-based. The player chooses Attack, Skill, or Run. Each Attack deals physical damage independently. The player selects Skill to spend MP on a stronger class strike. Run may flee based on agility; a failed run lets the enemy strike. Effective attributes and equipped gear feed player combat stats. Victory grants a small amount of experience and gold, and may drop an unowned catalog item. Defeat subtracts a fixed gold cost (never below zero). Fleeing changes nothing in the save. Daily and weekly quests remain the main experience source.

An empty active-skill loadout provides Power Strike in Chapters 1 and 2 and during practice. Power Strike costs 8 MP each time the player selects it. Equipping an active skill makes the equipped loadout available in combat.

### Chapter 1 Boss

The fifth stage uses a two-phase Boss with shield and enrage counters. Attack, Skill, and Run use the existing combat rules. Existing equipment still affects combat through effective attributes. A lethal hit ends the battle before a phase change or retaliation.

**Provisional settings.** The Boss starts shielded with 140 HP, 12 attack, and 8 defense. The shield halves Attack and Skill damage, rounded down to a minimum of 1. A surviving Boss at 50% HP or less enters phase 2, drops any remaining shield, and gains 5 attack.

Saved clears of stages 2 and 4 grant the shield and enrage counters, respectively. Entry allows missing items. Breaking the shield requires an active shield. Suppressing enrage requires active enrage and removes its attack bonus for the rest of the fight. Each successful use spends a turn, allows retaliation, and is limited to once per attempt. Items remain owned after use. Rejected actions leave HP, MP, and the turn count unchanged.

The finale keeps its existing rewards. Victory grants 7 EXP, 3 base gold, and a 15% chance of unowned equipment when an eligible item exists. Adventure passives can add victory gold. Defeat deducts up to 18 gold, capped by the current balance. Escape leaves campaign progress and rewards unchanged. Real-life quests retain their existing EXP and gold rules.

### Chapter 2 Desert and Ancient Temple

| Stage | Encounter | HP | ATK | DEF |
| --- | --- | ---: | ---: | ---: |
| 1 | Mummy | 74 | 13 | 7 |
| 2 | Mummy | 80 | 14 | 8 |
| 3 | Scorpion | 78 | 15 | 7 |
| 4 | Mummy | 88 | 14 | 9 |
| 5 | Elite Scorpion | 100 | 17 | 8 |
| 6 | Mummy | 98 | 15 | 9 |
| 7 | Scorpion | 96 | 16 | 8 |
| 8 | Scorpion | 104 | 17 | 9 |
| 9 | Temple Guardian Mummy | 120 | 18 | 10 |
| 10 | Ancient Temple Boss | 180 | 18 | 10 |

Stages 1–9 take place in the Desert. Stage 10 takes place in the Ancient Temple. Confirmed clears of
stages 5 and 9 grant the Leather Pouch and Golden Key, respectively. Ownership comes from saved
progress, including existing saves that already passed the source stages. The Golden Key permits
entry and stays owned. The Leather Pouch clears active Poison once per battle, spends a turn,
and allows retaliation.

- Phase 1 applies Poison on every third counterattack that the player survives. Poison deals 3 HP
  on each of the next two continuing turns, before retaliation. A failed Run counts. The antidote
  clears Poison before its tick, and an existing Poison can finish ticking after the phase change.
- At 50% HP or less, a surviving Boss enters phase 2. That action's retaliation is the first in
  phase 2. Every second counterattack that the player survives applies or refreshes one Quicksand
  charge. The next valid Skill deals 75% of its rolled damage, rounded down to a minimum of 1.
  Normal Attacks and rejected Skills leave the charge in place.
- A killing player hit or successful Run ends the battle before further ticks or counterattacks.
  Victory advances the cursor, and stage 10 opens Chapter 3. Defeat keeps the cursor and applies
  the existing gold loss. Escape leaves the save unchanged.

### Chapter 3 The Swamp

Frogfolk occupy stages 1–4 and 6–9. A Swamp Tree guards stages 5 and 10. Stronger Frogfolk fight
at stages 11–14. The Frog Emperor has 220 HP, 20 ATK and 12 DEF and fights in his own arena at stage 15.

- Phase 1 applies or refreshes one Slime charge after every second counterattack the player survives.
  The next valid normal Attack deals 75% of its rolled damage, rounded down to at least 1.
  Skills leave Slime in place.
- At 50% HP or below, a surviving Emperor transforms and clears Slime. The immediate retaliation
  counts as the first counterattack of phase 2. Every third surviving phase 2 counterattack applies
  Poison, which deals 4 HP before retaliation on each of the next two continuing turns.
- A confirmed stage 10 clear grants the Swamp Charm. It spends one turn to remove active Poison
  before the tick. It is optional for entry and usable once per attempt. Ownership survives reloads
  and is inherited from existing saves already past stage 10.
- Poison can defeat the player. A killing player hit or successful Run ends the battle immediately.
  Confirmed victory over the Frog Emperor opens Chapter 4.

### Story fragments

Confirmed Boss clears in Chapters 1–3 reveal The Keeper of the Keys, The One Who Traded a Name,
and The Borrowed Crown, respectively. The gallery reads saved campaign progress, so older saves
inherit the fragments they have earned. Practice, lost battles, and failed or pending settlements
grant no fragments. See the [Chapter 3 handoff](CHAPTER_3_BACKEND_HANDOFF.md) for tuning and asset mappings.

## What the rules refuse

- Negative experience, gold, or attributes
- A level below 1
- Completing a quest that is not active
- A quest with a blank title, an impossible due date, a parent that is not an open main quest, or a nested main quest
- Completing a quest that is not active, repeating a completion, or completing a main quest while a required sub quest is open
