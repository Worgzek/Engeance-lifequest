import { PersistenceError } from '@/data/errors';
import { requireUserId, supabase, throwIfError } from '@/data/supabase/client';
import { parseQuest, parseQuestCompletion, parseQuestOccurrence } from '@/domain/schemas';
import type { Quest, QuestCompletion, QuestOccurrence } from '@/domain/types';

interface QuestRow {
  id: string;
  title: string;
  description: string;
  category: string;
  quest_type: string;
  source: string;
  template_id: string | null;
  assigned_period: string | null;
  difficulty: string;
  status: string;
  parent_quest_id: string | null;
  due_on: string | null;
  recurrence: string;
  is_required: boolean;
  experience_reward: number;
  gold_reward: number;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  archived_at: string | null;
}

interface OccurrenceRow {
  id: string;
  quest_id: string;
  period_key: string;
  status: string;
  experience_reward: number;
  gold_reward: number;
  created_at: string;
  completed_at: string | null;
}

interface CompletionRow {
  id: string;
  quest_id: string;
  player_id: string;
  occurrence_id: string | null;
  experience_awarded: number;
  gold_awarded: number;
  base_experience: number;
  bonus_experience: number;
  bonus_lines: unknown;
  completed_at: string;
  quest_type: string | null;
  category: string | null;
  period_key: string | null;
}

function toQuest(row: QuestRow): Quest {
  return parseQuest({
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    questType: row.quest_type,
    source: row.source,
    templateId: row.template_id,
    assignedPeriod: row.assigned_period,
    difficulty: row.difficulty,
    status: row.status,
    parentQuestId: row.parent_quest_id,
    dueOn: row.due_on,
    recurrence: row.recurrence,
    required: row.is_required,
    experienceReward: row.experience_reward,
    goldReward: row.gold_reward,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
    archivedAt: row.archived_at,
  });
}

function toOccurrence(row: OccurrenceRow): QuestOccurrence {
  return parseQuestOccurrence({
    id: row.id,
    questId: row.quest_id,
    periodKey: row.period_key,
    status: row.status,
    experienceReward: row.experience_reward,
    goldReward: row.gold_reward,
    createdAt: row.created_at,
    completedAt: row.completed_at,
  });
}

function parseBonusLines(value: unknown): unknown {
  if (typeof value === 'string') {
    return JSON.parse(value) as unknown;
  }
  return value;
}

function completionFromRow(row: CompletionRow): QuestCompletion {
  return parseQuestCompletion({
    id: row.id,
    questId: row.quest_id,
    playerId: row.player_id,
    occurrenceId: row.occurrence_id,
    baseExperience: row.base_experience,
    bonusExperience: row.bonus_experience,
    bonusLines: parseBonusLines(row.bonus_lines),
    experienceAwarded: row.experience_awarded,
    goldAwarded: row.gold_awarded,
    completedAt: row.completed_at,
    recordedQuestType: row.quest_type,
    recordedCategory: row.category,
    recordedPeriodKey: row.period_key,
  });
}

export async function listQuests(): Promise<Quest[]> {
  const { data, error } = await supabase
    .from('quests')
    .select(
      'id, title, description, category, quest_type, source, template_id, assigned_period, difficulty, status, parent_quest_id, due_on, recurrence, is_required, experience_reward, gold_reward, created_at, updated_at, completed_at, archived_at',
    )
    .order('created_at', { ascending: false });
  throwIfError(error, 'Could not load quests.');
  return (data ?? []).map((row) => toQuest(row as QuestRow));
}

export async function getQuestById(questId: string): Promise<Quest | null> {
  const { data, error } = await supabase
    .from('quests')
    .select(
      'id, title, description, category, quest_type, source, template_id, assigned_period, difficulty, status, parent_quest_id, due_on, recurrence, is_required, experience_reward, gold_reward, created_at, updated_at, completed_at, archived_at',
    )
    .eq('id', questId)
    .maybeSingle();
  throwIfError(error, 'Could not load quest.');
  return data ? toQuest(data as QuestRow) : null;
}

export async function countCompletedQuests(): Promise<number> {
  const { count, error } = await supabase
    .from('quest_completions')
    .select('id', { count: 'exact', head: true });
  throwIfError(error, 'Could not count completions.');
  return count ?? 0;
}

export async function countCompletionsForQuest(questId: string): Promise<number> {
  const { count, error } = await supabase
    .from('quest_completions')
    .select('id', { count: 'exact', head: true })
    .eq('quest_id', questId);
  throwIfError(error, 'Could not count quest completions.');
  return count ?? 0;
}

export async function saveQuest(quest: Quest): Promise<void> {
  const { data, error } = await supabase
    .from('quests')
    .update({
      title: quest.title,
      description: quest.description,
      category: quest.category,
      quest_type: quest.questType,
      source: quest.source,
      template_id: quest.templateId,
      assigned_period: quest.assignedPeriod,
      difficulty: quest.difficulty,
      status: quest.status,
      parent_quest_id: quest.parentQuestId,
      due_on: quest.dueOn,
      recurrence: quest.recurrence,
      is_required: quest.required,
      experience_reward: quest.experienceReward,
      gold_reward: quest.goldReward,
      updated_at: quest.updatedAt,
      completed_at: quest.completedAt,
      archived_at: quest.archivedAt,
    })
    .eq('id', quest.id)
    .select('id');
  throwIfError(error, 'The quest could not be updated.');
  if (!data?.length) {
    throw new PersistenceError('The quest could not be updated.');
  }
}

export async function insertQuest(quest: Quest): Promise<void> {
  const playerId = await requireUserId();
  const { error } = await supabase.from('quests').insert({
    id: quest.id,
    player_id: playerId,
    title: quest.title,
    description: quest.description,
    category: quest.category,
    quest_type: quest.questType,
    source: quest.source,
    template_id: quest.templateId,
    assigned_period: quest.assignedPeriod,
    difficulty: quest.difficulty,
    status: quest.status,
    parent_quest_id: quest.parentQuestId,
    due_on: quest.dueOn,
    recurrence: quest.recurrence,
    is_required: quest.required,
    experience_reward: quest.experienceReward,
    gold_reward: quest.goldReward,
    created_at: quest.createdAt,
    updated_at: quest.updatedAt,
    completed_at: quest.completedAt,
    archived_at: quest.archivedAt,
  });
  throwIfError(error, 'Could not create the quest.');
}

export async function deleteQuestById(questId: string): Promise<void> {
  const { error: occurrenceError } = await supabase
    .from('quest_occurrences')
    .delete()
    .eq('quest_id', questId)
    .eq('status', 'active');
  throwIfError(occurrenceError, 'Could not clear quest occurrences.');

  const { data, error } = await supabase.from('quests').delete().eq('id', questId).select('id');
  throwIfError(error, 'The quest could not be deleted.');
  if (!data?.length) {
    throw new PersistenceError('The quest could not be deleted.');
  }
}

export async function listOccurrences(): Promise<QuestOccurrence[]> {
  const { data, error } = await supabase
    .from('quest_occurrences')
    .select('id, quest_id, period_key, status, experience_reward, gold_reward, created_at, completed_at')
    .order('created_at', { ascending: false });
  throwIfError(error, 'Could not load quest occurrences.');
  return (data ?? []).map((row) => toOccurrence(row as OccurrenceRow));
}

export async function insertOccurrence(occurrence: QuestOccurrence): Promise<void> {
  parseQuestOccurrence(occurrence);
  const playerId = await requireUserId();
  const { error } = await supabase.from('quest_occurrences').upsert(
    {
      id: occurrence.id,
      player_id: playerId,
      quest_id: occurrence.questId,
      period_key: occurrence.periodKey,
      status: occurrence.status,
      experience_reward: occurrence.experienceReward,
      gold_reward: occurrence.goldReward,
      created_at: occurrence.createdAt,
      completed_at: occurrence.completedAt,
    },
    { onConflict: 'quest_id,period_key', ignoreDuplicates: true },
  );
  throwIfError(error, 'Could not create quest occurrence.');
}

export async function saveOccurrence(occurrence: QuestOccurrence): Promise<void> {
  const { data, error } = await supabase
    .from('quest_occurrences')
    .update({
      status: occurrence.status,
      experience_reward: occurrence.experienceReward,
      gold_reward: occurrence.goldReward,
      completed_at: occurrence.completedAt,
    })
    .eq('id', occurrence.id)
    .select('id');
  throwIfError(error, 'The quest occurrence could not be updated.');
  if (!data?.length) {
    throw new PersistenceError('The quest occurrence could not be updated.');
  }
}

export async function listQuestCompletions(): Promise<QuestCompletion[]> {
  const { data, error } = await supabase
    .from('quest_completions')
    .select(
      'id, quest_id, player_id, occurrence_id, experience_awarded, gold_awarded, base_experience, bonus_experience, bonus_lines, completed_at, quest_type, category, period_key',
    )
    .order('completed_at', { ascending: false });
  throwIfError(error, 'Could not load quest completions.');
  return (data ?? []).map((row) => completionFromRow(row as CompletionRow));
}

export async function insertQuestCompletion(completion: QuestCompletion): Promise<void> {
  parseQuestCompletion(completion);
  const { error } = await supabase.from('quest_completions').insert({
    id: completion.id,
    quest_id: completion.questId,
    player_id: completion.playerId,
    occurrence_id: completion.occurrenceId,
    experience_awarded: completion.experienceAwarded,
    gold_awarded: completion.goldAwarded,
    base_experience: completion.baseExperience,
    bonus_experience: completion.bonusExperience,
    bonus_lines: completion.bonusLines,
    completed_at: completion.completedAt,
    quest_type: completion.recordedQuestType,
    category: completion.recordedCategory,
    period_key: completion.recordedPeriodKey,
  });
  throwIfError(error, 'Could not save quest completion.');
}
