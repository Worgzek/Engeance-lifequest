import type { TFunction } from 'i18next';

import { assertNever } from '@/domain/errors';
import { requirementTarget } from '@/domain/services/achievementService';
import type { MilestoneRequirement, UnlockedAchievement } from '@/domain/types';
import { localDateKey } from '@/domain/services/recurrence';

export function requirementLabel(requirement: MilestoneRequirement, t: TFunction): string {
  const count = String(requirementTarget(requirement));
  switch (requirement.type) {
    case 'quests_completed':
      return t('achievements.requirements.quests_completed', { count });
    case 'quest_type_completed':
      return t('achievements.requirements.quest_type_completed', {
        count,
        questType: t(`quests.types.${requirement.questType}`),
      });
    case 'category_completed':
      return t('achievements.requirements.category_completed', {
        count,
        category: t(`quests.categories.${requirement.category}`),
      });
    case 'level_reached':
      return t('achievements.requirements.level_reached', { count });
    case 'points_spent':
      return t('achievements.requirements.points_spent', { count });
    case 'skills_unlocked':
      return Number(count) === 1
        ? t('achievements.requirements.skills_unlocked_one', { count })
        : t('achievements.requirements.skills_unlocked_other', { count });
    case 'daily_streak':
      return t('achievements.requirements.daily_streak', { count });
    case 'weekly_streak':
      return t('achievements.requirements.weekly_streak', { count });
    case 'exploration_completed':
      return t('achievements.requirements.exploration_completed', { count });
    case 'exploration_distinct':
      return t('achievements.requirements.exploration_distinct', { count });
    case 'items_owned':
      return t('achievements.requirements.items_owned', { count });
    case 'slots_equipped':
      return t('achievements.requirements.slots_equipped', { count });
    case 'gold_earned':
      return t('achievements.requirements.gold_earned', { count });
    default:
      return assertNever(requirement);
  }
}

export function rewardLabel(gold: number, experience: number, t: TFunction): string {
  return t('achievements.reward', { gold: String(gold), exp: String(experience) });
}

export function unlockDate(entry: UnlockedAchievement): string {
  return localDateKey(new Date(entry.unlockedAt));
}
