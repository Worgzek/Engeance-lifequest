import { getDatabase } from '@/data/db/client';
import { insertQuest, listQuests } from '@/data/repositories/questRepository';
import { acceptSideQuestRecord } from '@/domain/services/systemQuestService';
import { createId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { useQuestStore } from '@/stores/questStore';

/** Adds a board quest to the log. It does not complete the quest or grant a reward. */
export async function acceptSideQuest(templateId: string): Promise<void> {
  const db = await getDatabase();
  const quests = await listQuests();
  const quest = acceptSideQuestRecord(quests, templateId, createId(), nowIso());

  await db.withTransactionAsync(async () => {
    await insertQuest(quest);
  });

  useQuestStore.getState().replaceQuest(quest);
}
