import { ACHIEVEMENTS } from '@/domain/catalog/achievements';
import { EQUIPMENT_CATALOG } from '@/domain/catalog/items';
import { assertNever } from '@/domain/errors';
import { applyExperience } from '@/domain/services/levelService';
import { localDateKey, mondayOf } from '@/domain/services/recurrence';
import { BASE_STAT_VALUE } from '@/domain/rules';
import type {
  Achievement,
  AchievementMilestone,
  Character,
  CharacterStats,
  MilestoneRequirement,
  Player,
  QuestCategory,
  QuestType,
  UnlockedAchievement,
} from '@/domain/types';
import { STAT_KEYS } from '@/domain/types';

export type AchievementScope = 'quest' | 'collection' | 'equipment' | 'attributes';

export interface CompletionFact {
  questId: string;
  questType: QuestType | null;
  category: QuestCategory | null;
  periodKey: string | null;
}

export interface AchievementProgressState {
  facts: readonly CompletionFact[];
  level: number;
  lifetimeGoldEarned: number;
  pointsSpent: number;
  skillsUnlocked: number;
  ownedItemIds: readonly string[];
  equippedSlots: number;
  today: Date;
}

export interface MilestoneGrant {
  /** Milestone id. Stable across catalog reward edits. */
  id: string;
  achievementId: string;
  milestoneId: string;
  tier: number;
  gold: number;
  experience: number;
}

export interface MilestoneProgress {
  milestone: AchievementMilestone;
  unlocked: boolean;
}

export interface AchievementProgress {
  achievement: Achievement;
  progress: number;
  milestones: MilestoneProgress[];
  next: AchievementMilestone | null;
  complete: boolean;
}

const SCOPE_TYPES: Record<AchievementScope, ReadonlySet<MilestoneRequirement['type']>> = {
  quest: new Set([
    'quests_completed',
    'quest_type_completed',
    'category_completed',
    'level_reached',
    'points_spent',
    'skills_unlocked',
    'daily_streak',
    'weekly_streak',
    'exploration_completed',
    'exploration_distinct',
    'gold_earned',
  ]),
  collection: new Set(['items_owned']),
  equipment: new Set(['slots_equipped']),
  attributes: new Set(['points_spent']),
};

const catalogItemIds = new Set(EQUIPMENT_CATALOG.map((item) => item.id));

export function pointsSpent(stats: CharacterStats): number {
  return STAT_KEYS.reduce((total, key) => total + Math.max(0, stats[key] - BASE_STAT_VALUE), 0);
}

export function ownedCatalogItemIds(itemIds: readonly string[]): string[] {
  return [...new Set(itemIds.filter((id) => catalogItemIds.has(id)))];
}

export function occupiedSlotCount(slots: readonly (string | null)[]): number {
  return slots.filter((slot) => slot !== null).length;
}

function periodDates(facts: readonly CompletionFact[], prefix: 'day' | 'week'): string[] {
  const dates = new Set<string>();
  for (const fact of facts) {
    if (fact.periodKey?.startsWith(`${prefix}:`)) {
      dates.add(fact.periodKey.slice(prefix.length + 1));
    }
  }
  return [...dates].sort();
}

function shiftDate(isoDate: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  const year = Number(match?.[1] ?? 0);
  const month = Number(match?.[2] ?? 1);
  const day = Number(match?.[3] ?? 1);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

function trailingStreak(dates: readonly string[], anchor: string, stepDays: number): number {
  if (!dates.includes(anchor)) {
    return 0;
  }
  let streak = 1;
  let cursor = anchor;
  const present = new Set(dates);
  for (;;) {
    cursor = shiftDate(cursor, -stepDays);
    if (!present.has(cursor)) {
      return streak;
    }
    streak += 1;
  }
}

/**
 * Consecutive local days ending today, or yesterday when today's daily is still open.
 * A gap, or a latest day older than yesterday, returns 0. Duplicate dates count once.
 */
export function activeDailyStreak(facts: readonly CompletionFact[], today: Date): number {
  const dates = periodDates(facts, 'day');
  if (dates.length === 0) {
    return 0;
  }
  const todayKey = localDateKey(today);
  const anchor = dates.includes(todayKey) ? todayKey : shiftDate(todayKey, -1);
  return trailingStreak(dates, anchor, 1);
}

/**
 * Consecutive local weeks ending this week, or last week when this week's weekly is still open.
 * Weeks are the Monday keys already used by quest occurrences.
 */
export function activeWeeklyStreak(facts: readonly CompletionFact[], today: Date): number {
  const dates = periodDates(facts, 'week');
  if (dates.length === 0) {
    return 0;
  }
  const thisWeek = localDateKey(mondayOf(today));
  const anchor = dates.includes(thisWeek) ? thisWeek : shiftDate(thisWeek, -7);
  return trailingStreak(dates, anchor, 7);
}

export function latestDailyPeriod(facts: readonly CompletionFact[]): string | null {
  const dates = periodDates(facts, 'day');
  const latest = dates[dates.length - 1];
  return latest ? `day:${latest}` : null;
}

export function latestWeeklyPeriod(facts: readonly CompletionFact[]): string | null {
  const dates = periodDates(facts, 'week');
  const latest = dates[dates.length - 1];
  return latest ? `week:${latest}` : null;
}

export function requirementTarget(requirement: MilestoneRequirement): number {
  switch (requirement.type) {
    case 'quests_completed':
    case 'quest_type_completed':
    case 'category_completed':
    case 'points_spent':
    case 'skills_unlocked':
    case 'exploration_completed':
    case 'exploration_distinct':
    case 'items_owned':
    case 'slots_equipped':
      return requirement.count;
    case 'level_reached':
      return requirement.level;
    case 'daily_streak':
      return requirement.days;
    case 'weekly_streak':
      return requirement.weeks;
    case 'gold_earned':
      return requirement.amount;
    default:
      return assertNever(requirement);
  }
}

export function measureProgress(requirement: MilestoneRequirement, state: AchievementProgressState): number {
  switch (requirement.type) {
    case 'quests_completed':
      return state.facts.length;
    case 'quest_type_completed':
      return state.facts.filter((fact) => fact.questType === requirement.questType).length;
    case 'category_completed':
      return state.facts.filter((fact) => fact.category === requirement.category).length;
    case 'level_reached':
      return state.level;
    case 'points_spent':
      return state.pointsSpent;
    case 'skills_unlocked':
      return state.skillsUnlocked;
    case 'daily_streak':
      return activeDailyStreak(state.facts, state.today);
    case 'weekly_streak':
      return activeWeeklyStreak(state.facts, state.today);
    case 'exploration_completed':
      return state.facts.filter((fact) => fact.category === 'exploration').length;
    case 'exploration_distinct':
      return new Set(
        state.facts.filter((fact) => fact.category === 'exploration' && fact.questId).map((fact) => fact.questId),
      ).size;
    case 'items_owned':
      return ownedCatalogItemIds(state.ownedItemIds).length;
    case 'slots_equipped':
      return state.equippedSlots;
    case 'gold_earned':
      return state.lifetimeGoldEarned;
    default:
      return assertNever(requirement);
  }
}

export function planMilestoneUnlocks(
  state: AchievementProgressState,
  unlockedMilestoneIds: readonly string[],
  scope: AchievementScope = 'quest',
): MilestoneGrant[] {
  const unlocked = new Set(unlockedMilestoneIds);
  const allowed = SCOPE_TYPES[scope];
  const grants: MilestoneGrant[] = [];
  for (const achievement of ACHIEVEMENTS) {
    achievement.milestones.forEach((tier, index) => {
      if (!allowed.has(tier.requirement.type) || unlocked.has(tier.id)) {
        return;
      }
      if (measureProgress(tier.requirement, state) >= requirementTarget(tier.requirement)) {
        grants.push({
          id: tier.id,
          achievementId: achievement.id,
          milestoneId: tier.id,
          tier: index + 1,
          gold: tier.reward.gold,
          experience: tier.reward.experience,
        });
      }
    });
  }
  return grants;
}

/**
 * Adds each grant's gold and experience once. It does not evaluate achievements again,
 * so experience from a milestone cannot unlock another milestone in the same pass.
 */
export function applyAchievementRewards(
  player: Player,
  character: Character,
  grants: readonly MilestoneGrant[],
  updatedAt: string,
): { player: Player; character: Character; levelsGained: number } {
  if (grants.length === 0) {
    return { player, character, levelsGained: 0 };
  }
  let nextPlayer = player;
  let nextCharacter = character;
  let levelsGained = 0;
  for (const grant of grants) {
    const progress = applyExperience(nextCharacter, grant.experience);
    levelsGained += progress.levelsGained;
    nextCharacter = {
      ...nextCharacter,
      level: progress.level,
      experience: progress.experience,
      unspentStatPoints: progress.unspentStatPoints,
      unspentSkillPoints: progress.unspentSkillPoints,
      updatedAt,
    };
    nextPlayer = {
      ...nextPlayer,
      gold: nextPlayer.gold + grant.gold,
      lifetimeGoldEarned: nextPlayer.lifetimeGoldEarned + grant.gold,
      updatedAt,
    };
  }
  return { player: nextPlayer, character: nextCharacter, levelsGained };
}

export function achievementProgress(
  state: AchievementProgressState,
  unlocked: readonly UnlockedAchievement[],
): AchievementProgress[] {
  const open = new Set(unlocked.map((entry) => entry.milestoneId));
  return ACHIEVEMENTS.map((achievement) => {
    const milestones = achievement.milestones.map((tier) => ({
      milestone: tier,
      unlocked: open.has(tier.id),
    }));
    const next = milestones.find((entry) => !entry.unlocked)?.milestone ?? null;
    const progress = next ? measureProgress(next.requirement, state) : requirementTarget(achievement.milestones.at(-1)!.requirement);
    return {
      achievement,
      progress,
      milestones,
      next,
      complete: next === null,
    };
  });
}

export function recentUnlocks(unlocked: readonly UnlockedAchievement[], limit = 4): UnlockedAchievement[] {
  return [...unlocked].sort((left, right) => right.unlockedAt.localeCompare(left.unlockedAt)).slice(0, limit);
}

export function milestoneTotals(unlocked: readonly UnlockedAchievement[]): {
  unlockedCount: number;
  totalCount: number;
  percent: number;
} {
  const totalCount = ACHIEVEMENTS.reduce((total, achievement) => total + achievement.milestones.length, 0);
  const unlockedCount = unlocked.length;
  return {
    unlockedCount,
    totalCount,
    percent: totalCount === 0 ? 0 : Math.floor((unlockedCount * 100) / totalCount),
  };
}
