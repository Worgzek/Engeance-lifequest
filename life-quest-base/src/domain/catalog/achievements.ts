import { parseAchievement } from '@/domain/schemas';
import type {
  Achievement,
  AchievementCategory,
  AchievementMilestone,
  MilestoneRequirement,
  QuestCategory,
} from '@/domain/types';

interface MilestoneDraft {
  id: string;
  requirement: MilestoneRequirement;
  gold: number;
  experience: number;
}

function milestone(draft: MilestoneDraft): AchievementMilestone {
  return {
    id: draft.id,
    requirement: draft.requirement,
    reward: { gold: draft.gold, experience: draft.experience },
  };
}

function achievement(
  id: string,
  category: AchievementCategory,
  icon: string,
  milestones: readonly MilestoneDraft[],
): Achievement {
  return parseAchievement({
    id,
    category,
    icon,
    milestones: milestones.map((entry) => milestone(entry)),
  });
}

const MASTERY_CATEGORIES = [
  'fitness',
  'learning',
  'work',
  'creative',
  'social',
  'health',
  'mindfulness',
  'exploration',
] as const satisfies readonly QuestCategory[];

const MASTERY_ICONS: Record<(typeof MASTERY_CATEGORIES)[number], string> = {
  fitness: 'barbell-outline',
  learning: 'school-outline',
  work: 'briefcase-outline',
  creative: 'color-palette-outline',
  social: 'people-outline',
  health: 'heart-outline',
  mindfulness: 'leaf-outline',
  exploration: 'compass-outline',
};

function mastery(category: (typeof MASTERY_CATEGORIES)[number]): Achievement {
  return achievement(`mastery-${category}`, 'category_mastery', MASTERY_ICONS[category], [
    {
      id: `mastery-${category}-5`,
      requirement: { type: 'category_completed', category, count: 5 },
      gold: 25,
      experience: 35,
    },
    {
      id: `mastery-${category}-25`,
      requirement: { type: 'category_completed', category, count: 25 },
      gold: 60,
      experience: 80,
    },
    {
      id: `mastery-${category}-100`,
      requirement: { type: 'category_completed', category, count: 100 },
      gold: 200,
      experience: 220,
    },
  ]);
}

const ACHIEVEMENT_CATALOG: readonly Achievement[] = [
  achievement('first-steps', 'quest_completion', 'footsteps-outline', [
    { id: 'first-steps', requirement: { type: 'quests_completed', count: 1 }, gold: 15, experience: 20 },
    { id: 'seasoned', requirement: { type: 'quests_completed', count: 10 }, gold: 35, experience: 45 },
    { id: 'first-steps-50', requirement: { type: 'quests_completed', count: 50 }, gold: 120, experience: 140 },
    { id: 'first-steps-100', requirement: { type: 'quests_completed', count: 100 }, gold: 250, experience: 260 },
  ]),
  achievement('quest-veteran', 'quest_completion', 'map-outline', [
    {
      id: 'quest-veteran-10',
      requirement: { type: 'quest_type_completed', questType: 'side', count: 10 },
      gold: 30,
      experience: 40,
    },
    {
      id: 'quest-veteran-50',
      requirement: { type: 'quest_type_completed', questType: 'side', count: 50 },
      gold: 100,
      experience: 120,
    },
    {
      id: 'quest-veteran-100',
      requirement: { type: 'quest_type_completed', questType: 'side', count: 100 },
      gold: 220,
      experience: 230,
    },
  ]),
  achievement('story-seeker', 'quest_completion', 'book-outline', [
    {
      id: 'story-seeker-1',
      requirement: { type: 'quest_type_completed', questType: 'main', count: 1 },
      gold: 15,
      experience: 20,
    },
    {
      id: 'story-seeker-5',
      requirement: { type: 'quest_type_completed', questType: 'main', count: 5 },
      gold: 40,
      experience: 50,
    },
    {
      id: 'story-seeker-10',
      requirement: { type: 'quest_type_completed', questType: 'main', count: 10 },
      gold: 80,
      experience: 90,
    },
  ]),
  achievement('daily-commitment', 'quest_completion', 'today-outline', [
    {
      id: 'daily-commitment-5',
      requirement: { type: 'quest_type_completed', questType: 'daily', count: 5 },
      gold: 25,
      experience: 35,
    },
    {
      id: 'daily-commitment-25',
      requirement: { type: 'quest_type_completed', questType: 'daily', count: 25 },
      gold: 70,
      experience: 80,
    },
    {
      id: 'daily-commitment-100',
      requirement: { type: 'quest_type_completed', questType: 'daily', count: 100 },
      gold: 200,
      experience: 220,
    },
  ]),
  achievement('weekly-challenger', 'quest_completion', 'calendar-outline', [
    {
      id: 'weekly-challenger-1',
      requirement: { type: 'quest_type_completed', questType: 'weekly', count: 1 },
      gold: 20,
      experience: 25,
    },
    {
      id: 'weekly-challenger-5',
      requirement: { type: 'quest_type_completed', questType: 'weekly', count: 5 },
      gold: 55,
      experience: 70,
    },
    {
      id: 'weekly-challenger-20',
      requirement: { type: 'quest_type_completed', questType: 'weekly', count: 20 },
      gold: 140,
      experience: 160,
    },
  ]),
  ...MASTERY_CATEGORIES.map((category) => mastery(category)),
  achievement('rising', 'character_progression', 'trending-up-outline', [
    { id: 'rising', requirement: { type: 'level_reached', level: 5 }, gold: 40, experience: 50 },
    { id: 'proven', requirement: { type: 'level_reached', level: 10 }, gold: 80, experience: 100 },
    { id: 'rising-20', requirement: { type: 'level_reached', level: 20 }, gold: 140, experience: 160 },
    { id: 'rising-30', requirement: { type: 'level_reached', level: 30 }, gold: 200, experience: 220 },
    { id: 'rising-50', requirement: { type: 'level_reached', level: 50 }, gold: 300, experience: 300 },
  ]),
  achievement('attribute-development', 'character_progression', 'options-outline', [
    { id: 'attribute-development-5', requirement: { type: 'points_spent', count: 5 }, gold: 20, experience: 25 },
    { id: 'attribute-development-15', requirement: { type: 'points_spent', count: 15 }, gold: 40, experience: 50 },
    { id: 'attribute-development-30', requirement: { type: 'points_spent', count: 30 }, gold: 70, experience: 90 },
    { id: 'attribute-development-60', requirement: { type: 'points_spent', count: 60 }, gold: 130, experience: 150 },
    { id: 'attribute-development-100', requirement: { type: 'points_spent', count: 100 }, gold: 250, experience: 260 },
  ]),
  // One class unlocks at most three passives (levels 1 / 5 / 10). Tiers stay within that cap.
  achievement('skilled-adventurer', 'character_progression', 'sparkles-outline', [
    { id: 'skilled-adventurer-1', requirement: { type: 'skills_unlocked', count: 1 }, gold: 15, experience: 20 },
    { id: 'skilled-adventurer-2', requirement: { type: 'skills_unlocked', count: 2 }, gold: 25, experience: 30 },
    { id: 'skilled-adventurer-3', requirement: { type: 'skills_unlocked', count: 3 }, gold: 35, experience: 45 },
  ]),
  achievement('daily-streak', 'consistency', 'flame-outline', [
    { id: 'daily-streak-3', requirement: { type: 'daily_streak', days: 3 }, gold: 20, experience: 25 },
    { id: 'daily-streak-7', requirement: { type: 'daily_streak', days: 7 }, gold: 40, experience: 50 },
    { id: 'daily-streak-14', requirement: { type: 'daily_streak', days: 14 }, gold: 70, experience: 90 },
    { id: 'daily-streak-30', requirement: { type: 'daily_streak', days: 30 }, gold: 140, experience: 160 },
    { id: 'daily-streak-60', requirement: { type: 'daily_streak', days: 60 }, gold: 280, experience: 280 },
  ]),
  achievement('weekly-streak', 'consistency', 'repeat-outline', [
    { id: 'weekly-streak-2', requirement: { type: 'weekly_streak', weeks: 2 }, gold: 30, experience: 40 },
    { id: 'weekly-streak-4', requirement: { type: 'weekly_streak', weeks: 4 }, gold: 60, experience: 80 },
    { id: 'weekly-streak-8', requirement: { type: 'weekly_streak', weeks: 8 }, gold: 120, experience: 140 },
    { id: 'weekly-streak-12', requirement: { type: 'weekly_streak', weeks: 12 }, gold: 240, experience: 250 },
  ]),
  achievement('curious-mind', 'exploration', 'eye-outline', [
    { id: 'curious-mind-1', requirement: { type: 'exploration_completed', count: 1 }, gold: 15, experience: 20 },
    { id: 'curious-mind-5', requirement: { type: 'exploration_completed', count: 5 }, gold: 35, experience: 45 },
    { id: 'curious-mind-15', requirement: { type: 'exploration_completed', count: 15 }, gold: 70, experience: 80 },
    { id: 'curious-mind-30', requirement: { type: 'exploration_completed', count: 30 }, gold: 130, experience: 150 },
  ]),
  achievement('world-wanderer', 'exploration', 'earth-outline', [
    { id: 'world-wanderer-3', requirement: { type: 'exploration_distinct', count: 3 }, gold: 30, experience: 40 },
    { id: 'world-wanderer-10', requirement: { type: 'exploration_distinct', count: 10 }, gold: 80, experience: 90 },
    { id: 'world-wanderer-25', requirement: { type: 'exploration_distinct', count: 25 }, gold: 160, experience: 180 },
  ]),
  achievement('first-purchase', 'collection', 'bag-outline', [
    { id: 'first-purchase-1', requirement: { type: 'items_owned', count: 1 }, gold: 15, experience: 15 },
    { id: 'first-purchase-3', requirement: { type: 'items_owned', count: 3 }, gold: 35, experience: 30 },
    { id: 'first-purchase-6', requirement: { type: 'items_owned', count: 6 }, gold: 60, experience: 60 },
    { id: 'first-purchase-9', requirement: { type: 'items_owned', count: 9 }, gold: 120, experience: 100 },
    { id: 'first-purchase-12', requirement: { type: 'items_owned', count: 12 }, gold: 200, experience: 180 },
  ]),
  achievement('equipped-adventurer', 'collection', 'shield-outline', [
    { id: 'equipped-adventurer-1', requirement: { type: 'slots_equipped', count: 1 }, gold: 15, experience: 15 },
    { id: 'equipped-adventurer-2', requirement: { type: 'slots_equipped', count: 2 }, gold: 40, experience: 40 },
    { id: 'equipped-adventurer-3', requirement: { type: 'slots_equipped', count: 3 }, gold: 80, experience: 80 },
  ]),
  achievement('coinpurse', 'quest_completion', 'cash-outline', [
    { id: 'coinpurse', requirement: { type: 'gold_earned', amount: 100 }, gold: 20, experience: 20 },
  ]),
];

const seenMilestoneIds = new Set<string>();
for (const entry of ACHIEVEMENT_CATALOG) {
  for (const tier of entry.milestones) {
    if (seenMilestoneIds.has(tier.id)) {
      throw new Error(`Duplicate achievement milestone id: ${tier.id}`);
    }
    seenMilestoneIds.add(tier.id);
  }
}

export const ACHIEVEMENTS: readonly Achievement[] = ACHIEVEMENT_CATALOG;

/** Older unlock rows used the achievement id as the only key. These map onto milestones. */
export const LEGACY_MILESTONE_ACHIEVEMENTS: Readonly<Record<string, string>> = {
  'first-steps': 'first-steps',
  seasoned: 'first-steps',
  rising: 'rising',
  proven: 'rising',
  coinpurse: 'coinpurse',
};

export function findAchievement(id: string): Achievement | null {
  return ACHIEVEMENTS.find((entry) => entry.id === id) ?? null;
}

export function findMilestone(id: string): { achievement: Achievement; milestone: AchievementMilestone } | null {
  for (const entry of ACHIEVEMENTS) {
    const tier = entry.milestones.find((milestone) => milestone.id === id);
    if (tier) {
      return { achievement: entry, milestone: tier };
    }
  }
  return null;
}
