import { QUEST_EXPERIENCE, QUEST_GOLD } from '@/domain/rules';
import type { QuestDifficulty, Reward } from '@/domain/types';

export function rewardForDifficulty(difficulty: QuestDifficulty): Reward {
  return {
    experience: QUEST_EXPERIENCE[difficulty],
    gold: QUEST_GOLD[difficulty],
    itemIds: [],
  };
}
