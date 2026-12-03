import { getDatabase } from '@/data/db/client';
import {
  countCompletionsForQuest,
  deleteQuestById,
  getQuestById,
  listQuests,
} from '@/data/repositories/questRepository';
import { DomainError } from '@/domain/errors';
import { canDeleteQuest } from '@/domain/services/questService';
import { useQuestStore } from '@/stores/questStore';

export async function deleteQuest(questId: string): Promise<void> {
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    const quest = await getQuestById(questId);
    if (!quest) {
      throw new DomainError('not_found');
    }
    const quests = await listQuests();
    const completions = await countCompletionsForQuest(questId);
    if (!canDeleteQuest(quest, quests, completions)) {
      throw new DomainError('not_deletable');
    }
    await deleteQuestById(questId);
  });

  useQuestStore.getState().removeQuest(questId);
}
