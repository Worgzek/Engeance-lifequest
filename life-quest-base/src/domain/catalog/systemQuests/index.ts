import { z } from 'zod';

import { DAILY_QUESTS } from '@/domain/catalog/systemQuests/dailyQuests';
import { MAIN_QUESTS, STARTER_CHAPTER_ID } from '@/domain/catalog/systemQuests/mainQuests';
import { SIDE_QUESTS } from '@/domain/catalog/systemQuests/sideQuests';
import type { SystemQuestTemplate } from '@/domain/catalog/systemQuests/types';
import { WEEKLY_QUESTS } from '@/domain/catalog/systemQuests/weeklyQuests';
import {
  CHARACTER_CLASS_IDS,
  QUEST_CATEGORIES,
  QUEST_DIFFICULTIES,
  QUEST_TYPES,
} from '@/domain/types';

const templateSchema = z.object({
  id: z.string().min(1),
  questType: z.enum(QUEST_TYPES),
  category: z.enum(QUEST_CATEGORIES),
  difficulty: z.enum(QUEST_DIFFICULTIES),
  parentTemplateId: z.string().min(1).nullable(),
  required: z.boolean(),
  nextTemplateId: z.string().min(1).nullable(),
  affinity: z.array(z.enum(CHARACTER_CLASS_IDS)),
});

function parseCatalog(
  name: string,
  templates: readonly SystemQuestTemplate[],
  minimum: number,
): readonly SystemQuestTemplate[] {
  const parsed = z.array(templateSchema).parse(templates) as SystemQuestTemplate[];
  if (parsed.length < minimum) {
    throw new Error(`${name} needs at least ${minimum} templates.`);
  }
  return parsed;
}

export const MAIN_QUEST_TEMPLATES = parseCatalog('Main quests', MAIN_QUESTS, 2);
export const DAILY_QUEST_TEMPLATES = parseCatalog('Daily quests', DAILY_QUESTS, 3);
export const WEEKLY_QUEST_TEMPLATES = parseCatalog('Weekly quests', WEEKLY_QUESTS, 3);
export const SIDE_QUEST_TEMPLATES = parseCatalog('Side quests', SIDE_QUESTS, 10);

export const SYSTEM_QUEST_TEMPLATES: readonly SystemQuestTemplate[] = [
  ...MAIN_QUEST_TEMPLATES,
  ...DAILY_QUEST_TEMPLATES,
  ...WEEKLY_QUEST_TEMPLATES,
  ...SIDE_QUEST_TEMPLATES,
];

const ids = new Set<string>();
for (const template of SYSTEM_QUEST_TEMPLATES) {
  if (ids.has(template.id)) {
    throw new Error(`Duplicate system quest template ${template.id}.`);
  }
  ids.add(template.id);
}

for (const template of SYSTEM_QUEST_TEMPLATES) {
  if (template.parentTemplateId && !ids.has(template.parentTemplateId)) {
    throw new Error(`Missing parent template ${template.parentTemplateId}.`);
  }
  if (template.nextTemplateId && !ids.has(template.nextTemplateId)) {
    throw new Error(`Missing next template ${template.nextTemplateId}.`);
  }
}

export function systemQuestTemplate(id: string): SystemQuestTemplate | null {
  return SYSTEM_QUEST_TEMPLATES.find((template) => template.id === id) ?? null;
}

export { STARTER_CHAPTER_ID };
export type { SystemQuestTemplate };
