import { getDatabase } from '@/data/db/client';
import { insertOccurrence, listOccurrences, listQuests } from '@/data/repositories/questRepository';
import { DomainError } from '@/domain/errors';
import { planOccurrences } from '@/domain/services/questService';
import type { Quest, QuestOccurrence } from '@/domain/types';
import { createId } from '@/lib/id';
import { useAuthStore } from '@/stores/authStore';

export async function syncQuestOccurrences(
  knownQuests?: readonly Quest[],
): Promise<QuestOccurrence[]> {
  const accountId = useAuthStore.getState().user?.id;
  const requireActiveAccount = () => {
    if (!accountId || useAuthStore.getState().user?.id !== accountId) throw new DomainError('account_changed');
  };
  const db = await getDatabase();
  requireActiveAccount();
  const quests = knownQuests ? [...knownQuests] : await listQuests();
  requireActiveAccount();
  const existing = await listOccurrences();
  requireActiveAccount();
  const missing = planOccurrences(quests, existing, new Date(), createId);
  if (missing.length === 0) {
    return existing;
  }

  await db.withTransactionAsync(async () => {
    for (const occurrence of missing) {
      requireActiveAccount();
      await insertOccurrence(occurrence);
    }
  });

  requireActiveAccount();
  const updated = await listOccurrences();
  requireActiveAccount();
  return updated;
}
