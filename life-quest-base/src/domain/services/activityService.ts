import {
  activeDailyStreak,
  activeWeeklyStreak,
  requirementTarget,
  type AchievementProgress,
  type CompletionFact,
} from '@/domain/services/achievementService';
import { isAssignedNow } from '@/domain/services/questService';
import { localDateKey, mondayOf, periodKey } from '@/domain/services/recurrence';
import { availableSideTemplates } from '@/domain/services/systemQuestService';
import type { Quest, QuestCompletion, QuestOccurrence, QuestType } from '@/domain/types';

/** A completion row is enough. Overview totals never recompute rewards. */
export type ActivityRecord = Pick<
  QuestCompletion,
  | 'id'
  | 'questId'
  | 'completedAt'
  | 'experienceAwarded'
  | 'goldAwarded'
  | 'recordedQuestType'
  | 'recordedCategory'
  | 'recordedPeriodKey'
>;

export interface DayMark {
  dateKey: string;
  active: boolean;
  isToday: boolean;
}

export interface ActivityOverview {
  todayKey: string;
  dailyCompleted: number;
  dailyTotal: number;
  todayExperience: number;
  todayGold: number;
  dailyStreak: number;
  weeklyCompleted: number;
  weeklyTotal: number;
  weekExperience: number;
  weekGold: number;
  weeklyStreak: number;
  week: DayMark[];
}

export type SuggestionKind = 'daily' | 'main' | 'side' | 'milestone';

export interface ActivitySuggestion {
  kind: SuggestionKind;
  questId: string | null;
  achievementId: string | null;
  current: number | null;
  target: number | null;
}

export interface UpcomingMilestone {
  achievementId: string;
  current: number;
  target: number;
}

const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

export function completionDateKey(completedAt: string): string {
  const date = new Date(completedAt);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return localDateKey(date);
}

export function weekdayKey(dateKey: string): (typeof WEEKDAY_KEYS)[number] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  const year = Number(match?.[1] ?? 1970);
  const month = Number(match?.[2] ?? 1);
  const day = Number(match?.[3] ?? 1);
  return WEEKDAY_KEYS[new Date(year, month - 1, day).getDay()] ?? 'mon';
}

export function rewardTotals(records: readonly ActivityRecord[]): { experience: number; gold: number } {
  return records.reduce(
    (totals, record) => ({
      experience: totals.experience + record.experienceAwarded,
      gold: totals.gold + record.goldAwarded,
    }),
    { experience: 0, gold: 0 },
  );
}

export function completionsOnDate(records: readonly ActivityRecord[], dateKey: string): ActivityRecord[] {
  return records
    .filter((record) => completionDateKey(record.completedAt) === dateKey)
    .sort((left, right) => right.completedAt.localeCompare(left.completedAt));
}

export function activeDateKeys(records: readonly ActivityRecord[]): Set<string> {
  return new Set(records.map((record) => completionDateKey(record.completedAt)).filter((key) => key.length > 0));
}

/** Monday-first month grid. Null cells are the padding around the month. */
export function monthCells(year: number, month: number): (string | null)[] {
  const first = new Date(year, month, 1);
  const pad = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: pad }, () => null);
  for (let day = 1; day <= days; day += 1) {
    cells.push(localDateKey(new Date(year, month, day)));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

function weekDateKeys(now: Date): string[] {
  const monday = mondayOf(now);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
    return localDateKey(date);
  });
}

function factsFrom(records: readonly ActivityRecord[]): CompletionFact[] {
  return records.map((record) => ({
    questId: record.questId,
    questType: record.recordedQuestType,
    category: record.recordedCategory,
    periodKey: record.recordedPeriodKey,
  }));
}

function assignedQuests(quests: readonly Quest[], questType: Extract<QuestType, 'daily' | 'weekly'>, now: Date): Quest[] {
  return quests
    .filter(
      (quest) =>
        quest.questType === questType && quest.status === 'active' && !quest.archivedAt && isAssignedNow(quest, now),
    )
    .sort((left, right) => left.id.localeCompare(right.id));
}

function occurrenceDone(quest: Quest, occurrences: readonly QuestOccurrence[], now: Date): boolean {
  if (quest.recurrence === 'none') {
    return false;
  }
  const key = periodKey(quest.recurrence, now);
  return occurrences.some(
    (occurrence) => occurrence.questId === quest.id && occurrence.periodKey === key && occurrence.status === 'completed',
  );
}

function periodCounts(
  quests: readonly Quest[],
  occurrences: readonly QuestOccurrence[],
  questType: Extract<QuestType, 'daily' | 'weekly'>,
  now: Date,
): { completed: number; total: number } {
  const assigned = assignedQuests(quests, questType, now);
  return {
    completed: assigned.filter((quest) => occurrenceDone(quest, occurrences, now)).length,
    total: assigned.length,
  };
}

export function activityOverview(
  quests: readonly Quest[],
  occurrences: readonly QuestOccurrence[],
  records: readonly ActivityRecord[],
  now: Date,
): ActivityOverview {
  const todayKey = localDateKey(now);
  const weekKeys = weekDateKeys(now);
  const todayRecords = completionsOnDate(records, todayKey);
  const weekRecords = records.filter((record) => weekKeys.includes(completionDateKey(record.completedAt)));
  const todayRewards = rewardTotals(todayRecords);
  const weekRewards = rewardTotals(weekRecords);
  const daily = periodCounts(quests, occurrences, 'daily', now);
  const weekly = periodCounts(quests, occurrences, 'weekly', now);
  const facts = factsFrom(records);
  const active = activeDateKeys(records);
  return {
    todayKey,
    dailyCompleted: daily.completed,
    dailyTotal: daily.total,
    todayExperience: todayRewards.experience,
    todayGold: todayRewards.gold,
    dailyStreak: activeDailyStreak(facts, now),
    weeklyCompleted: weekly.completed,
    weeklyTotal: weekly.total,
    weekExperience: weekRewards.experience,
    weekGold: weekRewards.gold,
    weeklyStreak: activeWeeklyStreak(facts, now),
    week: weekKeys.map((dateKey) => ({
      dateKey,
      active: active.has(dateKey),
      isToday: dateKey === todayKey,
    })),
  };
}

export function firstOpenQuest(
  quests: readonly Quest[],
  occurrences: readonly QuestOccurrence[],
  questType: Extract<QuestType, 'daily' | 'weekly'>,
  now: Date,
): string | null {
  return assignedQuests(quests, questType, now).find((quest) => !occurrenceDone(quest, occurrences, now))?.id ?? null;
}

export function upcomingMilestone(views: readonly AchievementProgress[]): UpcomingMilestone | null {
  const ranked = views.flatMap((view, index) => {
    if (!view.next) {
      return [];
    }
    const target = requirementTarget(view.next.requirement);
    return [{ achievementId: view.achievement.id, current: view.progress, target, index }];
  });
  if (ranked.length === 0) {
    return null;
  }
  ranked.sort((left, right) => {
    const leftRatio = left.target === 0 ? 1 : left.current / left.target;
    const rightRatio = right.target === 0 ? 1 : right.current / right.target;
    if (rightRatio !== leftRatio) {
      return rightRatio - leftRatio;
    }
    return left.index - right.index;
  });
  const best = ranked[0];
  if (!best) {
    return null;
  }
  return { achievementId: best.achievementId, current: best.current, target: best.target };
}

export function activitySuggestions(
  quests: readonly Quest[],
  occurrences: readonly QuestOccurrence[],
  now: Date,
  milestone: UpcomingMilestone | null,
): ActivitySuggestion[] {
  const suggestions: ActivitySuggestion[] = [];
  const dailyId = firstOpenQuest(quests, occurrences, 'daily', now);
  if (dailyId) {
    suggestions.push({ kind: 'daily', questId: dailyId, achievementId: null, current: null, target: null });
  }
  const main = quests
    .filter((quest) => quest.questType === 'main' && quest.status === 'active' && !quest.archivedAt)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id))[0];
  if (main) {
    suggestions.push({ kind: 'main', questId: main.id, achievementId: null, current: null, target: null });
  }
  if (availableSideTemplates(quests).length > 0) {
    suggestions.push({ kind: 'side', questId: null, achievementId: null, current: null, target: null });
  }
  if (milestone) {
    suggestions.push({
      kind: 'milestone',
      questId: null,
      achievementId: milestone.achievementId,
      current: milestone.current,
      target: milestone.target,
    });
  }
  return suggestions;
}
