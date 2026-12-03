import type { CharacterClassId, QuestCategory, QuestDifficulty, QuestType } from '@/domain/types';

/**
 * A system quest template is data. Rewards come from the difficulty table.
 * Titles and descriptions live in the locale catalogs, keyed by `id`.
 */
export interface SystemQuestTemplate {
  id: string;
  questType: QuestType;
  category: QuestCategory;
  difficulty: QuestDifficulty;
  parentTemplateId: string | null;
  required: boolean;
  nextTemplateId: string | null;
  affinity: readonly CharacterClassId[];
}
