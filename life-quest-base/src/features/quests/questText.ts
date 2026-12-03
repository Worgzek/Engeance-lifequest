import { SYSTEM_QUEST_TEMPLATES } from '@/domain/catalog/systemQuests';
import type { QuestText } from '@/domain/services/questService';
import type { Quest } from '@/domain/types';

type Translate = (key: string) => string;

export function questTitle(quest: Quest, t: Translate): string {
  if (!quest.templateId) {
    return quest.title;
  }
  return t(`quests.catalog.${quest.templateId}.title`);
}

export function questDescription(quest: Quest, t: Translate): string {
  if (!quest.templateId) {
    return quest.description;
  }
  return t(`quests.catalog.${quest.templateId}.description`);
}

export function catalogLabels(t: Translate): Record<string, QuestText> {
  const labels: Record<string, QuestText> = {};
  for (const template of SYSTEM_QUEST_TEMPLATES) {
    labels[template.id] = {
      title: t(`quests.catalog.${template.id}.title`),
      description: t(`quests.catalog.${template.id}.description`),
    };
  }
  return labels;
}
