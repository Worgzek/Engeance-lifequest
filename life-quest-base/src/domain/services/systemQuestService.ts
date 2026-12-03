import {
  DAILY_QUEST_TEMPLATES,
  SIDE_QUEST_TEMPLATES,
  STARTER_CHAPTER_ID,
  SYSTEM_QUEST_TEMPLATES,
  WEEKLY_QUEST_TEMPLATES,
  systemQuestTemplate,
} from '@/domain/catalog/systemQuests';
import type { SystemQuestTemplate } from '@/domain/catalog/systemQuests';
import { DomainError } from '@/domain/errors';
import { localDateKey, mondayOf, periodKey } from '@/domain/services/recurrence';
import { createQuest, questEntries, type QuestEntry, type QuestText } from '@/domain/services/questService';
import type { CharacterClassId, Quest, QuestType, StoredClassId } from '@/domain/types';
import { CHARACTER_CLASS_IDS } from '@/domain/types';

const DAILY_ASSIGNMENT_COUNT = 3;
const WEEKLY_ASSIGNMENT_COUNT = 3;

export interface SystemQuestPlan {
  created: Quest[];
  updated: Quest[];
}

export interface QuestLogSections {
  story: QuestEntry[];
  dailies: QuestEntry[];
  weeklies: QuestEntry[];
  acceptedSides: QuestEntry[];
  custom: QuestEntry[];
}

/**
 * Assignment uses the device's local calendar date, the same calendar as quest
 * period keys. The serial is that date written as UTC midnight, so a daylight-saving
 * shift cannot repeat or skip a local day, and the language does not change the set.
 */
export function localDaySerial(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

export function localWeekSerial(date: Date): number {
  const monday = mondayOf(date);
  return Math.floor(localDaySerial(monday) / 7);
}

export function selectTemplates<T>(templates: readonly T[], count: number, serial: number): T[] {
  if (templates.length === 0 || count <= 0) {
    return [];
  }
  const start = ((serial % templates.length) + templates.length) % templates.length;
  return Array.from({ length: Math.min(count, templates.length) }, (_, offset) => {
    const template = templates[(start + offset) % templates.length];
    if (!template) {
      throw new DomainError('not_found');
    }
    return template;
  });
}

export function assignedDailyTemplates(date: Date): readonly SystemQuestTemplate[] {
  return selectTemplates(DAILY_QUEST_TEMPLATES, DAILY_ASSIGNMENT_COUNT, localDaySerial(date));
}

export function assignedWeeklyTemplates(date: Date): readonly SystemQuestTemplate[] {
  return selectTemplates(WEEKLY_QUEST_TEMPLATES, WEEKLY_ASSIGNMENT_COUNT, localWeekSerial(date));
}

/** Affinity is a suggestion. Every class can take every template. */
export function isQuestOpenToClass(
  _template: SystemQuestTemplate,
  _classId: StoredClassId | null,
): boolean {
  return true;
}

export function templateRecommendsClass(
  template: SystemQuestTemplate,
  classId: StoredClassId | null,
): boolean {
  if (!classId || !(CHARACTER_CLASS_IDS as readonly string[]).includes(classId)) {
    return false;
  }
  return template.affinity.includes(classId as CharacterClassId);
}

export function planSystemQuestChanges(
  quests: readonly Quest[],
  now: Date,
  timestamp: string,
  createId: () => string,
): SystemQuestPlan {
  const pool = [...quests];
  const created: Quest[] = [];
  const updated: Quest[] = [];

  const findTemplate = (templateId: string): Quest | undefined =>
    pool.find((quest) => quest.templateId === templateId);

  const remember = (quest: Quest): void => {
    const index = pool.findIndex((item) => item.id === quest.id);
    if (index >= 0) {
      pool[index] = quest;
      return;
    }
    pool.push(quest);
  };

  const build = (
    template: SystemQuestTemplate,
    parentQuestId: string | null,
    assignedPeriod: string | null,
  ): Quest => {
    const quest = createQuest({
      id: createId(),
      title: template.id,
      description: template.id,
      category: template.category,
      difficulty: template.difficulty,
      questType: template.questType,
      source: 'system',
      templateId: template.id,
      assignedPeriod,
      parentQuestId,
      required: template.required,
      createdAt: timestamp,
      quests: pool,
    });
    created.push(quest);
    remember(quest);
    return quest;
  };

  const childUnlocked = (template: SystemQuestTemplate): boolean => {
    if (!template.required) {
      return true;
    }
    const previous = SYSTEM_QUEST_TEMPLATES.find((item) => item.nextTemplateId === template.id);
    if (!previous) {
      return true;
    }
    return findTemplate(previous.id)?.status === 'completed';
  };

  const ensureChapter = (chapterId: string): Quest => {
    const chapter = systemQuestTemplate(chapterId);
    if (!chapter || chapter.questType !== 'main') {
      throw new DomainError('not_found');
    }
    const existing = findTemplate(chapterId);
    const main = existing ?? build(chapter, null, null);
    for (const sub of SYSTEM_QUEST_TEMPLATES.filter((template) => template.parentTemplateId === chapterId)) {
      if (findTemplate(sub.id) || !childUnlocked(sub)) {
        continue;
      }
      build(sub, main.id, null);
    }
    return main;
  };

  let chapterId: string | null = STARTER_CHAPTER_ID;
  const seen = new Set<string>();
  while (chapterId && !seen.has(chapterId)) {
    seen.add(chapterId);
    const main = ensureChapter(chapterId);
    const template = systemQuestTemplate(chapterId);
    chapterId = main.status === 'completed' ? (template?.nextTemplateId ?? null) : null;
  }

  rotate('daily', assignedDailyTemplates(now), periodKey('daily', now));
  rotate('weekly', assignedWeeklyTemplates(now), periodKey('weekly', now));

  return { created, updated };

  function rotate(questType: Extract<QuestType, 'daily' | 'weekly'>, selected: readonly SystemQuestTemplate[], period: string): void {
    const selectedIds = new Set(selected.map((template) => template.id));
    for (const template of selected) {
      const existing = findTemplate(template.id);
      if (!existing) {
        build(template, null, period);
        continue;
      }
      if (existing.assignedPeriod === period && existing.archivedAt === null) {
        continue;
      }
      const next = { ...existing, assignedPeriod: period, archivedAt: null, updatedAt: timestamp };
      updated.push(next);
      remember(next);
    }
    for (const quest of [...pool]) {
      if (quest.source !== 'system' || quest.questType !== questType || !quest.templateId) {
        continue;
      }
      if (selectedIds.has(quest.templateId) || quest.archivedAt) {
        continue;
      }
      const next = { ...quest, archivedAt: timestamp, updatedAt: timestamp };
      updated.push(next);
      remember(next);
    }
  }
}

export function acceptSideQuestRecord(
  quests: readonly Quest[],
  templateId: string,
  id: string,
  timestamp: string,
): Quest {
  const template = SIDE_QUEST_TEMPLATES.find((item) => item.id === templateId);
  if (!template || template.parentTemplateId) {
    throw new DomainError('not_found');
  }
  if (quests.some((quest) => quest.templateId === templateId)) {
    throw new DomainError('already_accepted');
  }
  return createQuest({
    id,
    title: template.id,
    description: template.id,
    category: template.category,
    difficulty: template.difficulty,
    questType: 'side',
    source: 'system',
    templateId: template.id,
    parentQuestId: null,
    required: false,
    createdAt: timestamp,
    quests,
  });
}

export function questLogSections(
  quests: readonly Quest[],
  occurrences: Parameters<typeof questEntries>[1],
  now: Date,
  labels?: Readonly<Record<string, QuestText>>,
): QuestLogSections {
  const active = questEntries(quests, occurrences, 'all', '', now, labels);
  return {
    story: active.filter((entry) => entry.quest.source === 'system' && entry.quest.questType === 'main'),
    dailies: active.filter((entry) => entry.quest.questType === 'daily'),
    weeklies: active.filter((entry) => entry.quest.questType === 'weekly'),
    acceptedSides: active.filter(
      (entry) =>
        entry.quest.source === 'system' && entry.quest.questType === 'side' && !entry.quest.parentQuestId,
    ),
    custom: active.filter(
      (entry) =>
        entry.quest.source === 'custom' &&
        entry.quest.questType !== 'daily' &&
        entry.quest.questType !== 'weekly',
    ),
  };
}

export function availableSideTemplates(quests: readonly Quest[]): readonly SystemQuestTemplate[] {
  const taken = new Set(quests.map((quest) => quest.templateId).filter((id): id is string => id !== null));
  return SIDE_QUEST_TEMPLATES.filter((template) => !taken.has(template.id));
}

export function boardSideQuests(quests: readonly Quest[], status: 'active' | 'completed'): Quest[] {
  return quests.filter(
    (quest) =>
      quest.source === 'system' &&
      quest.questType === 'side' &&
      !quest.parentQuestId &&
      quest.status === status &&
      !quest.archivedAt,
  );
}

export type StoryQuestState = 'available' | 'completed' | 'locked';

export interface StoryObjectiveView {
  templateId: string;
  questId: string | null;
  state: StoryQuestState;
  required: boolean;
  /** The deed that must be completed before this one is created. */
  lockedBy: string | null;
  recommended: boolean;
}

export interface StoryChapterView {
  number: number;
  templateId: string;
  questId: string | null;
  state: StoryQuestState;
  requiredDone: number;
  requiredTotal: number;
  /** Previous chapter, when this chapter has not been created yet. */
  lockedBy: string | null;
  objectives: StoryObjectiveView[];
}

export interface StoryBoard {
  chapters: StoryChapterView[];
  recommendedTemplateId: string | null;
}

function previousTemplate(templateId: string): SystemQuestTemplate | null {
  return SYSTEM_QUEST_TEMPLATES.find((template) => template.nextTemplateId === templateId) ?? null;
}

/**
 * The story log derived from the catalog and the quests already saved.
 * Missing rows stay locked. Existing rows are never invented a second time.
 */
export function storyBoard(quests: readonly Quest[]): StoryBoard {
  const chapters = SYSTEM_QUEST_TEMPLATES.filter(
    (template) => template.questType === 'main' && template.parentTemplateId === null,
  );
  const views: StoryChapterView[] = [];
  let recommendedTemplateId: string | null = null;

  for (const [index, chapter] of chapters.entries()) {
    const row = quests.find((quest) => quest.templateId === chapter.id) ?? null;
    const previousChapter = previousTemplate(chapter.id);
    const previousRow = previousChapter
      ? (quests.find((quest) => quest.templateId === previousChapter.id) ?? null)
      : null;
    const previousComplete = !previousChapter || previousRow?.status === 'completed';
    // Later chapters stay locked until the previous main quest is completed.
    const state: StoryQuestState = !previousComplete
      ? 'locked'
      : !row
        ? 'locked'
        : row.status === 'completed'
          ? 'completed'
          : 'available';
    const objectives = SYSTEM_QUEST_TEMPLATES.filter((template) => template.parentTemplateId === chapter.id).map(
      (template) => {
        const quest = quests.find((item) => item.templateId === template.id) ?? null;
        let objectiveState: StoryQuestState = !quest
          ? 'locked'
          : quest.status === 'completed'
            ? 'completed'
            : 'available';
        if (state === 'locked' && objectiveState === 'available') {
          objectiveState = 'locked';
        }
        const previous = previousTemplate(template.id);
        return {
          templateId: template.id,
          questId: quest?.id ?? null,
          state: objectiveState,
          required: template.required,
          lockedBy:
            objectiveState === 'locked'
              ? state === 'locked'
                ? (previousChapter?.id ?? chapter.id)
                : (previous?.id ?? chapter.id)
              : null,
          recommended: false,
        };
      },
    );
    const required = objectives.filter((objective) => objective.required);
    views.push({
      number: index + 1,
      templateId: chapter.id,
      questId: row?.id ?? null,
      state,
      requiredDone: required.filter((objective) => objective.state === 'completed').length,
      requiredTotal: required.length,
      lockedBy: state === 'locked' ? (previousChapter?.id ?? null) : null,
      objectives,
    });

    if (recommendedTemplateId || state === 'locked' || state === 'completed') {
      continue;
    }
    const nextRequired = required.find((objective) => objective.state !== 'completed');
    if (nextRequired?.state === 'available') {
      recommendedTemplateId = nextRequired.templateId;
    } else if (!nextRequired && state === 'available') {
      recommendedTemplateId = chapter.id;
    }
  }

  return {
    chapters: views.map((chapter) => ({
      ...chapter,
      objectives: chapter.objectives.map((objective) => ({
        ...objective,
        recommended: objective.templateId === recommendedTemplateId,
      })),
    })),
    recommendedTemplateId,
  };
}

export { localDateKey };
