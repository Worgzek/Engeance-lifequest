import type { QuestDifficulty } from '@/domain/types';

/** Experience required to leave a level uses round(base * level ^ exponent). */
export const LEVEL_EXPERIENCE_BASE = 100;
export const LEVEL_EXPERIENCE_EXPONENT = 1.5;

/** Unspent attribute points granted each time the character gains a level. */
export const STAT_POINTS_PER_LEVEL = 3;

/** Skill-tree points granted each time the character gains a level. */
export const SKILL_POINTS_PER_LEVEL = 2;

/** Highest rank a skill can reach in the tree. */
export const SKILL_MAX_LEVEL = 5;

/** Active skills that may be equipped for Story combat at once. */
export const MAX_EQUIPPED_ACTIVE_SKILLS = 5;

/** Added to each of a class's primary attributes. It is not stored on the character. */
export const CLASS_PRIMARY_STAT_BONUS = 3;

export const CHARACTER_NAME_MIN = 2;
export const CHARACTER_NAME_MAX = 24;

/** Every new character starts with this value in each attribute. */
export const BASE_STAT_VALUE = 5;

/** Guards applyExperience against a runaway level loop. */
export const MAX_LEVELS_PER_GRANT = 100;

/**
 * Share of a quest's base experience added by one matching passive skill.
 * Each matching skill rounds its own share, then the shares are added.
 */
export const PASSIVE_EXPERIENCE_RATE = 0.1;

export const QUEST_EXPERIENCE: Record<QuestDifficulty, number> = {
  trivial: 15,
  easy: 30,
  normal: 60,
  hard: 110,
  epic: 200,
  legendary: 360,
};

export const QUEST_GOLD: Record<QuestDifficulty, number> = {
  trivial: 5,
  easy: 12,
  normal: 25,
  hard: 50,
  epic: 100,
  legendary: 200,
};

/** Campaign combat stays a side loop. Daily quests remain the main EXP source. */
export const CAMPAIGN_CHAPTER_STAGE_COUNTS = [5, 10, 15, 15, 15] as const;
export const CAMPAIGN_SKILL_MP_COST = 8;
export const CAMPAIGN_RUN_BASE_CHANCE = 0.35;
export const CAMPAIGN_RUN_AGILITY_FACTOR = 0.02;
export const CAMPAIGN_RUN_MAX_CHANCE = 0.8;

/** Provisional Chapter 1 demo tuning. The finale keeps its existing rewards and slot. */
export const CHAPTER_ONE_BOSS_TUNING = {
  maxHp: 140,
  attack: 12,
  defense: 8,
  shieldDamagePercent: 50,
  enrageHpPercent: 50,
  enrageAttackBonus: 5,
} as const;

/** Chapter 2 stages 1–9 in order, as [HP, ATK, DEF]. */
export const CHAPTER_TWO_ENEMY_TUNING = [
  [74, 13, 7],
  [80, 14, 8],
  [78, 15, 7],
  [88, 14, 9],
  [100, 17, 8],
  [98, 15, 9],
  [96, 16, 8],
  [104, 17, 9],
  [120, 18, 10],
] as const;

export const CHAPTER_TWO_BOSS_TUNING = {
  enemy: [180, 18, 10],
  phaseChangeHpPercent: 50,
  poison: { everyCounterattacks: 3, damagePerTurn: 3, durationTurns: 2 },
  quicksand: { everyCounterattacks: 2, skillPenaltyPercent: 25 },
} as const;

/** Chapter 3 stages 1–14 in order, as [HP, ATK, DEF]. */
export const CHAPTER_THREE_ENEMY_TUNING = [
  [98, 15, 8],
  [104, 15, 8],
  [110, 16, 8],
  [116, 16, 9],
  [140, 18, 10],
  [120, 16, 9],
  [124, 17, 9],
  [128, 17, 9],
  [132, 17, 10],
  [160, 19, 11],
  [144, 18, 10],
  [148, 18, 10],
  [152, 19, 11],
  [156, 19, 11],
] as const;

export const CHAPTER_THREE_BOSS_TUNING = {
  enemy: [220, 20, 12],
  phaseChangeHpPercent: 50,
  slime: { everyCounterattacks: 2, attackPenaltyPercent: 25 },
  poison: { everyCounterattacks: 3, damagePerTurn: 4, durationTurns: 2 },
} as const;
