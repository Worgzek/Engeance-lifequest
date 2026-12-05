import { z } from 'zod';

import type {
  Achievement,
  Character,
  CharacterClass,
  Equipment,
  InventoryEntry,
  Item,
  Player,
  Quest,
  QuestCompletion,
  QuestOccurrence,
  Skill,
  UnlockedAchievement,
} from '@/domain/types';
import {
  ACHIEVEMENT_CATEGORIES,
  AVATAR_IDS,
  CHARACTER_CLASS_IDS,
  EQUIPMENT_SLOTS,
  ITEM_RARITIES,
  QUEST_CATEGORIES,
  QUEST_DIFFICULTIES,
  QUEST_RECURRENCES,
  QUEST_SOURCES,
  QUEST_STATUSES,
  QUEST_TYPES,
  SKILL_CATEGORIES,
  STAT_KEYS,
  STORED_CLASS_IDS,
} from '@/domain/types';
import { isCalendarDate } from '@/domain/services/recurrence';

/** PostgREST returns offsets like +00:00; app writers use ...Z. Accept both, normalize to Z. */
const isoTimestamp = z
  .iso.datetime({ offset: true })
  .transform((value) => new Date(value).toISOString());

export const campaignProgressSchema = z.object({
  playerId: z.string().min(1),
  chapterIndex: z.number().int().positive(),
  stagesCleared: z.number().int().nonnegative(),
  updatedAt: isoTimestamp,
});

export const campaignBossConfigSchema = z.object({
  enrageHpPercent: z.number().int().min(1).max(99),
  enrageAttackBonus: z.number().int().positive(),
  shieldDamagePercent: z.number().int().min(1).max(99),
  requiresStoryItems: z.boolean(),
  storyItems: z.array(z.object({
    id: z.string().min(1),
    sourceStageIndex: z.number().int().nonnegative(),
    effect: z.enum(['break-shield', 'suppress-enrage']),
  })).min(2).max(3),
}).refine(
  ({ storyItems }) =>
    new Set(storyItems.map(({ id }) => id)).size === storyItems.length &&
    storyItems.some(({ effect }) => effect === 'break-shield') &&
    storyItems.some(({ effect }) => effect === 'suppress-enrage'),
  'Boss items need unique IDs and both counterplay effects.',
);

const campaignPoisonConfigSchema = z.object({
  everyCounterattacks: z.number().int().positive(),
  damagePerTurn: z.number().int().positive(),
  durationTurns: z.number().int().positive(),
});

export const campaignTempleBossConfigSchema = z.object({
  mechanic: z.literal('poison-quicksand'),
  phaseChangeHpPercent: z.number().int().min(1).max(99),
  poison: campaignPoisonConfigSchema,
  quicksand: z.object({
    everyCounterattacks: z.number().int().positive(),
    skillPenaltyPercent: z.number().int().min(1).max(99),
  }),
  storyItems: z.array(z.object({
    id: z.string().min(1),
    sourceStageIndex: z.number().int().nonnegative(),
    effect: z.enum(['cleanse-poison', 'unlock-entry']),
  })).length(2),
}).refine(
  ({ storyItems: [first, second] }) => first && second && first.id !== second.id && first.effect !== second.effect,
  'Temple items need unique IDs, one antidote and one entry key.',
);

export const campaignSwampBossConfigSchema = z.object({
  mechanic: z.literal('slime-poison'),
  phaseChangeHpPercent: z.number().int().min(1).max(99),
  slime: z.object({
    everyCounterattacks: z.number().int().positive(),
    attackPenaltyPercent: z.number().int().min(1).max(99),
  }),
  poison: campaignPoisonConfigSchema,
  storyItems: z.array(z.object({
    id: z.string().min(1),
    sourceStageIndex: z.number().int().nonnegative(),
    effect: z.literal('cleanse-poison'),
  })).length(1),
});

export const characterStatsSchema = z.object({
  strength: z.number().int().nonnegative(),
  vitality: z.number().int().nonnegative(),
  intelligence: z.number().int().nonnegative(),
  agility: z.number().int().nonnegative(),
  wisdom: z.number().int().nonnegative(),
});

export const characterClassSchema = z.object({
  id: z.enum(CHARACTER_CLASS_IDS),
  primaryStats: z.tuple([z.enum(STAT_KEYS), z.enum(STAT_KEYS)]),
  skillId: z.string().min(1),
});

export const playerSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1),
  gold: z.number().int().nonnegative(),
  lifetimeGoldEarned: z.number().int().nonnegative(),
  onboardingCompleted: z.boolean(),
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});

export const characterSchema = z.object({
  id: z.string().min(1),
  playerId: z.string().min(1),
  name: z.string().min(1),
  classId: z.enum(STORED_CLASS_IDS).nullable(),
  avatarId: z.enum(AVATAR_IDS).nullable(),
  level: z.number().int().positive(),
  experience: z.number().int().nonnegative(),
  unspentStatPoints: z.number().int().nonnegative(),
  unspentSkillPoints: z.number().int().nonnegative(),
  stats: characterStatsSchema,
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});

const dueOnSchema = z
  .string()
  .refine((value) => isCalendarDate(value))
  .nullable();

export const questSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  category: z.enum(QUEST_CATEGORIES),
  questType: z.enum(QUEST_TYPES),
  source: z.enum(QUEST_SOURCES),
  templateId: z.string().min(1).nullable(),
  assignedPeriod: z.string().min(1).nullable(),
  difficulty: z.enum(QUEST_DIFFICULTIES),
  status: z.enum(QUEST_STATUSES),
  parentQuestId: z.string().min(1).nullable(),
  dueOn: dueOnSchema,
  recurrence: z.enum(QUEST_RECURRENCES),
  required: z.boolean(),
  experienceReward: z.number().int().nonnegative(),
  goldReward: z.number().int().nonnegative(),
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
  completedAt: isoTimestamp.nullable(),
  archivedAt: isoTimestamp.nullable(),
});

export const questOccurrenceSchema = z.object({
  id: z.string().min(1),
  questId: z.string().min(1),
  periodKey: z.string().min(1),
  status: z.enum(QUEST_STATUSES),
  experienceReward: z.number().int().nonnegative(),
  goldReward: z.number().int().nonnegative(),
  createdAt: isoTimestamp,
  completedAt: isoTimestamp.nullable(),
});

export const passiveExperienceShareSchema = z.object({
  skillId: z.string().min(1),
  experience: z.number().int().nonnegative(),
});

export const questCompletionSchema = z
  .object({
    id: z.string().min(1),
    questId: z.string().min(1),
    playerId: z.string().min(1),
    occurrenceId: z.string().min(1).nullable(),
    baseExperience: z.number().int().nonnegative(),
    bonusExperience: z.number().int().nonnegative(),
    bonusLines: z.array(passiveExperienceShareSchema),
    experienceAwarded: z.number().int().nonnegative(),
    goldAwarded: z.number().int().nonnegative(),
    completedAt: isoTimestamp,
    recordedQuestType: z.enum(QUEST_TYPES).nullable(),
    recordedCategory: z.enum(QUEST_CATEGORIES).nullable(),
    recordedPeriodKey: z.string().min(1).nullable(),
  })
  .superRefine((completion, context) => {
    const shares = completion.bonusLines.reduce((total, line) => total + line.experience, 0);
    if (completion.baseExperience + completion.bonusExperience !== completion.experienceAwarded) {
      context.addIssue({
        code: 'custom',
        message: 'awarded experience must equal base plus bonus',
        path: ['experienceAwarded'],
      });
    }
    if (shares !== completion.bonusExperience) {
      context.addIssue({
        code: 'custom',
        message: 'bonus experience must equal the stored skill shares',
        path: ['bonusExperience'],
      });
    }
  });

export const itemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  rarity: z.enum(ITEM_RARITIES),
  slot: z.enum(EQUIPMENT_SLOTS).nullable(),
  statBonuses: characterStatsSchema,
  goldValue: z.number().int().nonnegative(),
});

export const inventoryEntrySchema = z.object({
  id: z.string().min(1),
  playerId: z.string().min(1),
  itemId: z.string().min(1),
  quantity: z.number().int().positive(),
  acquiredAt: isoTimestamp,
});

export const equipmentSchema = z.object({
  playerId: z.string().min(1),
  weaponItemId: z.string().min(1).nullable(),
  armorItemId: z.string().min(1).nullable(),
  accessoryItemId: z.string().min(1).nullable(),
});

export const skillSchema = z.object({
  id: z.string().min(1),
  classId: z.enum(CHARACTER_CLASS_IDS),
  category: z.enum(SKILL_CATEGORIES),
  maxLevel: z.number().int().positive(),
  gridX: z.number().int(),
  gridY: z.number().int(),
  requiredLevel: z.number().int().positive().nullable(),
  requiresSkillId: z.string().min(1).nullable(),
  statKey: z.enum(STAT_KEYS).nullable(),
  statPerRank: z.number().int().nonnegative(),
});

export const characterSkillSchema = z.object({
  characterId: z.string().min(1),
  skillId: z.string().min(1),
  level: z.number().int().positive(),
  unlockedAt: isoTimestamp,
});

export const milestoneRequirementSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('quests_completed'), count: z.number().int().positive() }),
  z.object({
    type: z.literal('quest_type_completed'),
    questType: z.enum(QUEST_TYPES),
    count: z.number().int().positive(),
  }),
  z.object({
    type: z.literal('category_completed'),
    category: z.enum(QUEST_CATEGORIES),
    count: z.number().int().positive(),
  }),
  z.object({ type: z.literal('level_reached'), level: z.number().int().positive() }),
  z.object({ type: z.literal('points_spent'), count: z.number().int().positive() }),
  z.object({ type: z.literal('skills_unlocked'), count: z.number().int().positive() }),
  z.object({ type: z.literal('daily_streak'), days: z.number().int().positive() }),
  z.object({ type: z.literal('weekly_streak'), weeks: z.number().int().positive() }),
  z.object({ type: z.literal('exploration_completed'), count: z.number().int().positive() }),
  z.object({ type: z.literal('exploration_distinct'), count: z.number().int().positive() }),
  z.object({ type: z.literal('items_owned'), count: z.number().int().positive() }),
  z.object({ type: z.literal('slots_equipped'), count: z.number().int().positive() }),
  z.object({ type: z.literal('gold_earned'), amount: z.number().int().positive() }),
]);

export const achievementMilestoneSchema = z.object({
  id: z.string().min(1),
  requirement: milestoneRequirementSchema,
  reward: z.object({
    gold: z.number().int().nonnegative(),
    experience: z.number().int().nonnegative(),
  }),
});

export const achievementSchema = z.object({
  id: z.string().min(1),
  category: z.enum(ACHIEVEMENT_CATEGORIES),
  icon: z.string().min(1),
  milestones: z.array(achievementMilestoneSchema).min(1),
});

export const unlockedAchievementSchema = z.object({
  playerId: z.string().min(1),
  achievementId: z.string().min(1),
  milestoneId: z.string().min(1),
  unlockedAt: isoTimestamp,
  goldAwarded: z.number().int().nonnegative(),
  experienceAwarded: z.number().int().nonnegative(),
});

export const achievementStreakSchema = z.object({
  playerId: z.string().min(1),
  dailyStreak: z.number().int().nonnegative(),
  dailyLastPeriod: z.string().min(1).nullable(),
  weeklyStreak: z.number().int().nonnegative(),
  weeklyLastPeriod: z.string().min(1).nullable(),
});

export function parsePlayer(value: unknown): Player {
  return playerSchema.parse(value);
}

export function parseCharacter(value: unknown): Character {
  return characterSchema.parse(value);
}

export function parseQuest(value: unknown): Quest {
  return questSchema.parse(value);
}

export function parseQuestOccurrence(value: unknown): QuestOccurrence {
  return questOccurrenceSchema.parse(value);
}

export function parseQuestCompletion(value: unknown): QuestCompletion {
  return questCompletionSchema.parse(value);
}

export function parseItem(value: unknown): Item {
  return itemSchema.parse(value);
}

export function parseInventoryEntry(value: unknown): InventoryEntry {
  return inventoryEntrySchema.parse(value);
}

export function parseEquipment(value: unknown): Equipment {
  return equipmentSchema.parse(value);
}

export function parseCharacterClass(value: unknown): CharacterClass {
  return characterClassSchema.parse(value);
}

export function parseSkill(value: unknown): Skill {
  return skillSchema.parse(value);
}

export function parseAchievement(value: unknown): Achievement {
  return achievementSchema.parse(value);
}

export function parseUnlockedAchievement(value: unknown): UnlockedAchievement {
  return unlockedAchievementSchema.parse(value);
}
