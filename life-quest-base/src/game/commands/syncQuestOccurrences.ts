import { getDatabase } from '@/data/db/client';
import { insertOccurrence, listOccurrences, listQuests } from '@/data/repositories/questRepository';
import { planOccurrences } from '@/domain/services/questService';
import type { Quest, QuestOccurrence } from '@/domain/types';
import { createId } from '@/lib/id';

export async function syncQuestOccurrences(
  knownQuests?: readonly Quest[],
): Promise<QuestOccurrence[]> {
  const db = await getDatabase();
  const quests = knownQuests ? [...knownQuests] : await listQuests();
  const existing = await listOccurrences();
  const missing = planOccurrences(quests, existing, new Date(), createId);
  if (missing.length === 0) {
    return existing;
  }

  await db.withTransactionAsync(async () => {
    for (const occurrence of missing) {
      await insertOccurrence(occurrence);
    }
  });

  return listOccurrences();
}
