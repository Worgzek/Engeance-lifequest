import { getDatabase } from '@/data/db/client';
import { insertQuest, listQuestCompletions, listQuests, saveQuest } from '@/data/repositories/questRepository';
import { DomainError } from '@/domain/errors';
import { planSystemQuestChanges } from '@/domain/services/systemQuestService';
import type { Quest, QuestOccurrence } from '@/domain/types';
import { syncQuestOccurrences } from '@/game/commands/syncQuestOccurrences';
import { createId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { useAuthStore } from '@/stores/authStore';
import { useQuestStore } from '@/stores/questStore';

let pendingAssignment: {
  accountId: string;
  promise: Promise<{ quests: Quest[]; occurrences: QuestOccurrence[] }>;
} | null = null;

/**
 * Assigns the starter story, today's three dailies, and this week's three weeklies.
 * Calling it again on the same local day and week does not add quests or change the set.
 * Overlapping calls share one write so a reload cannot insert the same template twice.
 */
export function assignSystemQuests(now = new Date()): Promise<{
  quests: Quest[];
  occurrences: QuestOccurrence[];
}> {
  const accountId = useAuthStore.getState().user?.id;
  if (!accountId) return Promise.reject(new DomainError('account_changed'));
  if (pendingAssignment?.accountId === accountId) return pendingAssignment.promise;
  const promise = assignOnce(now, accountId).finally(() => {
    if (pendingAssignment?.promise === promise) pendingAssignment = null;
  });
  pendingAssignment = { accountId, promise };
  return promise;
}

async function assignOnce(now: Date, accountId: string): Promise<{
  quests: Quest[];
  occurrences: QuestOccurrence[];
}> {
  const requireActiveAccount = () => {
    if (useAuthStore.getState().user?.id !== accountId) throw new DomainError('account_changed');
  };
  const db = await getDatabase();
  requireActiveAccount();
  const quests = await listQuests();
  requireActiveAccount();
  const plan = planSystemQuestChanges(quests, now, nowIso(), createId);

  if (plan.created.length > 0 || plan.updated.length > 0) {
    await db.withTransactionAsync(async () => {
      for (const quest of plan.created) {
        requireActiveAccount();
        await insertQuest(quest);
      }
      for (const quest of plan.updated) {
        requireActiveAccount();
        await saveQuest(quest);
      }
    });
  }

  requireActiveAccount();
  const next = plan.created.length > 0 || plan.updated.length > 0 ? await listQuests() : quests;
  requireActiveAccount();
  const [occurrences, completions] = await Promise.all([
    syncQuestOccurrences(next),
    listQuestCompletions(),
  ]);
  requireActiveAccount();
  useQuestStore.getState().setLog(next, occurrences, completions);
  return { quests: next, occurrences };
}
