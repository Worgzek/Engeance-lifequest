import { SKILLS } from '@/domain/catalog/skills';
import { PASSIVE_EXPERIENCE_RATE } from '@/domain/rules';
import { localDateKey } from '@/domain/services/recurrence';
import type {
  PassiveExperienceShare,
  Quest,
  QuestCategory,
  QuestDifficulty,
  QuestOccurrence,
  QuestType,
} from '@/domain/types';

type PassiveEffect =
  | { kind: 'categories'; categories: readonly QuestCategory[] }
  | { kind: 'questTypes'; questTypes: readonly QuestType[] }
  | { kind: 'difficulties'; difficulties: readonly QuestDifficulty[] }
  | { kind: 'dailyStreak' }
  | { kind: 'dailyFollowUp' };

/**
 * One place decides which quests a passive skill matches.
 * Home is absent on purpose: it is the neutral category.
 */
const PASSIVE_EFFECTS: Record<string, PassiveEffect> = {
  warrior_core: { kind: 'categories', categories: ['fitness'] },
  discipline: { kind: 'categories', categories: ['fitness'] },
  endurance: { kind: 'categories', categories: ['health', 'fitness'] },
  unbreakable: { kind: 'dailyStreak' },
  iron_guard: { kind: 'categories', categories: ['health'] },
  bulwark: { kind: 'difficulties', difficulties: ['hard', 'epic', 'legendary'] },
  mage_core: { kind: 'categories', categories: ['learning'] },
  insight: { kind: 'categories', categories: ['learning'] },
  'deep-understanding': { kind: 'categories', categories: ['learning'] },
  'arcane-insight': { kind: 'questTypes', questTypes: ['main'] },
  warding_mind: { kind: 'categories', categories: ['mindfulness'] },
  clarity: { kind: 'questTypes', questTypes: ['weekly'] },
  assassin_core: { kind: 'categories', categories: ['work', 'mindfulness'] },
  veil: { kind: 'categories', categories: ['work', 'mindfulness'] },
  'silent-momentum': { kind: 'dailyFollowUp' },
  'perfect-execution': { kind: 'difficulties', difficulties: ['hard', 'epic', 'legendary'] },
  smoke_veil: { kind: 'categories', categories: ['work'] },
  ghostwalk: { kind: 'dailyFollowUp' },
  ranger_core: { kind: 'categories', categories: ['exploration'] },
  trail: { kind: 'categories', categories: ['exploration'] },
  adaptability: { kind: 'categories', categories: ['creative', 'social'] },
  pathfinder: { kind: 'questTypes', questTypes: ['weekly'] },
  camouflage: { kind: 'categories', categories: ['exploration'] },
  wild_sense: { kind: 'categories', categories: ['creative', 'social'] },
};

export interface PassiveRewardInput {
  baseExperience: number;
  quest: Pick<Quest, 'id' | 'category' | 'questType' | 'difficulty'>;
  /** skillId → rank (1–5). Only unlocked passives should appear. */
  skillLevels: Readonly<Record<string, number>>;
  occurrences: readonly QuestOccurrence[];
  quests: readonly Quest[];
  completedAt: Date;
}

function previousLocalDateKey(date: Date): string {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return localDateKey(local);
}

function dailyQuestIds(quests: readonly Quest[]): Set<string> {
  return new Set(quests.filter((quest) => quest.questType === 'daily').map((quest) => quest.id));
}

function effectMatches(effect: PassiveEffect, input: PassiveRewardInput): boolean {
  const { quest } = input;
  if (effect.kind === 'categories') {
    return effect.categories.includes(quest.category);
  }
  if (effect.kind === 'questTypes') {
    return effect.questTypes.includes(quest.questType);
  }
  if (effect.kind === 'difficulties') {
    return effect.difficulties.includes(quest.difficulty);
  }

  const dailies = dailyQuestIds(input.quests);
  if (!dailies.has(quest.id) && quest.questType !== 'daily') {
    return false;
  }
  if (quest.questType !== 'daily') {
    return false;
  }

  if (effect.kind === 'dailyStreak') {
    const yesterday = `day:${previousLocalDateKey(input.completedAt)}`;
    return input.occurrences.some(
      (occurrence) =>
        occurrence.status === 'completed' &&
        occurrence.periodKey === yesterday &&
        dailies.has(occurrence.questId),
    );
  }

  const today = `day:${localDateKey(input.completedAt)}`;
  return input.occurrences.some(
    (occurrence) =>
      occurrence.status === 'completed' &&
      occurrence.periodKey === today &&
      occurrence.questId !== quest.id &&
      dailies.has(occurrence.questId),
  );
}

/** One rounded share per matching skill, in the order the skills were unlocked. */
export function passiveExperienceShares(input: PassiveRewardInput): PassiveExperienceShare[] {
  if (!Number.isInteger(input.baseExperience) || input.baseExperience < 0) {
    return [];
  }

  const shares: PassiveExperienceShare[] = [];
  for (const [skillId, level] of Object.entries(input.skillLevels)) {
    const skill = SKILLS.find((entry) => entry.id === skillId);
    const effect = PASSIVE_EFFECTS[skillId];
    if (!skill || skill.category !== 'passive' || !effect || !effectMatches(effect, input)) {
      continue;
    }
    const rank = Math.max(1, Math.min(5, level));
    const rate = PASSIVE_EXPERIENCE_RATE * (1 + 0.2 * (rank - 1));
    const experience = Math.round(input.baseExperience * rate);
    if (experience > 0) {
      shares.push({ skillId, experience });
    }
  }
  return shares;
}

/** Extra experience from unlocked passives. The base reward is not included. */
export function passiveExperienceBonus(input: PassiveRewardInput): number {
  return passiveExperienceShares(input).reduce((total, share) => total + share.experience, 0);
}
