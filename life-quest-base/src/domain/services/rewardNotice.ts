import type { MilestoneGrant } from '@/domain/services/achievementService';
import { STAT_POINTS_PER_LEVEL } from '@/domain/rules';
import type { QuestCompletionResult } from '@/domain/services/questService';
import type { Quest, QuestCompletion } from '@/domain/types';

/** A stored quest reward, an achievement grant, or both. Dismissing it changes nothing. */
export type QuestRewardNotice =
  | {
      source: 'quest';
      quest: Quest;
      completion: QuestCompletion;
      level: number;
      levelsGained: number;
      pointsEarned: number;
      milestones: MilestoneGrant[];
    }
  | {
      source: 'achievement';
      quest: null;
      completion: null;
      level: number;
      levelsGained: number;
      pointsEarned: number;
      milestones: MilestoneGrant[];
    };

/**
 * Copies the stored completion onto a notice. It does not look at current skills
 * or compute a new bonus.
 */
export function questRewardNotice(
  result: QuestCompletionResult,
  milestones: readonly MilestoneGrant[] = [],
  achievementLevels = 0,
  finalLevel = result.character.level,
): Extract<QuestRewardNotice, { source: 'quest' }> {
  const levelsGained = result.levelsGained + achievementLevels;
  return {
    source: 'quest',
    quest: result.quest,
    completion: result.completion,
    level: finalLevel,
    levelsGained,
    pointsEarned: levelsGained * STAT_POINTS_PER_LEVEL,
    milestones: [...milestones],
  };
}

export function achievementRewardNotice(input: {
  level: number;
  levelsGained: number;
  milestones: readonly MilestoneGrant[];
}): Extract<QuestRewardNotice, { source: 'achievement' }> {
  return {
    source: 'achievement',
    quest: null,
    completion: null,
    level: input.level,
    levelsGained: input.levelsGained,
    pointsEarned: input.levelsGained * STAT_POINTS_PER_LEVEL,
    milestones: [...input.milestones],
  };
}
