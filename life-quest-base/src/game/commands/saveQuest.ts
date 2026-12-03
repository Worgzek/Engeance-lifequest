import { getDatabase } from '@/data/db/client';
import {
  countCompletionsForQuest,
  getQuestById,
  insertQuest,
  listOccurrences,
  listQuests,
  saveOccurrence,
  saveQuest,
} from '@/data/repositories/questRepository';
import { DomainError } from '@/domain/errors';
import { currentPeriodKey } from '@/domain/services/recurrence';
import { createQuest, editQuest, type QuestDraft } from '@/domain/services/questService';
import { createId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { useQuestStore } from '@/stores/questStore';

export async function createQuestCommand(draft: QuestDraft): Promise<string> {
  const db = await getDatabase();
  const quests = await listQuests();
  const quest = createQuest({
    ...draft,
    id: createId(),
    createdAt: nowIso(),
    quests,
  });

  await db.withTransactionAsync(async () => {
    await insertQuest(quest);
  });
  useQuestStore.getState().replaceQuest(quest);
  return quest.id;
}

export async function updateQuestCommand(questId: string, draft: QuestDraft): Promise<void> {
  const db = await getDatabase();
  const editedAt = nowIso();
  const quests = await listQuests();
  const current = quests.find((quest) => quest.id === questId);
  if (!current) {
    throw new DomainError('not_found');
  }
  const hasHistory = (await countCompletionsForQuest(questId)) > 0;
  const next = editQuest(current, draft, quests, editedAt, hasHistory);
  const occurrences = await listOccurrences();
  const openOccurrence =
    next.recurrence === 'none'
      ? null
      : (occurrences.find(
          (occurrence) =>
            occurrence.questId === next.id &&
            occurrence.periodKey === currentPeriodKey(next.recurrence, new Date()) &&
            occurrence.status === 'active',
        ) ?? null);
  const updatedOccurrence = openOccurrence
    ? {
        ...openOccurrence,
        experienceReward: next.experienceReward,
        goldReward: next.goldReward,
      }
    : null;

  await db.withTransactionAsync(async () => {
    await saveQuest(next);
    if (updatedOccurrence) {
      await saveOccurrence(updatedOccurrence);
    }
  });

  useQuestStore.getState().replaceQuest(next);
  if (updatedOccurrence) {
    useQuestStore.getState().replaceOccurrence(updatedOccurrence);
  }
}
