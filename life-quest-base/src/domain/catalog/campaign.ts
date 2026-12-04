import { CAMPAIGN_CHAPTER_STAGE_COUNTS, CHAPTER_ONE_BOSS_TUNING } from '@/domain/rules';
import { campaignBossConfigSchema } from '@/domain/schemas';
import type { CampaignBossConfig, CampaignChapter, CampaignStage } from '@/domain/types';

const CHAPTER_META = [
  { id: 'campaign-ashwood', enemyPrefix: 'ash' },
  { id: 'campaign-mirepath', enemyPrefix: 'mire' },
  { id: 'campaign-ironvale', enemyPrefix: 'iron' },
  { id: 'campaign-stormreach', enemyPrefix: 'storm' },
  { id: 'campaign-nightspire', enemyPrefix: 'night' },
] as const;

const ENEMY_KEYS = ['wolf', 'bandit', 'shade', 'brute', 'wisp', 'scout', 'guard', 'beast'] as const;

const chapterOneBossStageIndex = CAMPAIGN_CHAPTER_STAGE_COUNTS[0] - 1;
const { maxHp, attack, defense, ...bossRules } = CHAPTER_ONE_BOSS_TUNING;
const chapterOneBoss: CampaignBossConfig = campaignBossConfigSchema.refine(
  ({ storyItems }) => storyItems.every(({ sourceStageIndex }) => sourceStageIndex < chapterOneBossStageIndex),
  'Story items must be earned in a stage before the Boss.',
).parse({
  ...bossRules,
  // Provisional demo configuration. Confirm source stages and entry policy with the team.
  requiresStoryItems: false,
  storyItems: [
    { id: 'ch1-shield-counter', sourceStageIndex: 1, effect: 'break-shield' },
    { id: 'ch1-enrage-counter', sourceStageIndex: 3, effect: 'suppress-enrage' },
  ],
});

function stageRewards(chapterIndex: number, stageIndex: number): Pick<
  CampaignStage,
  'experienceReward' | 'goldReward' | 'defeatGoldLoss' | 'lootChance'
> {
  return {
    // Intentionally small — daily quests stay the main EXP source.
    experienceReward: 4 + chapterIndex * 2 + Math.floor(stageIndex / 4),
    goldReward: 2 + chapterIndex + Math.floor(stageIndex / 5),
    defeatGoldLoss: 8 + chapterIndex * 6 + stageIndex,
    lootChance: 0.12 + chapterIndex * 0.03,
  };
}

function buildStage(chapterIndex: number, stageIndex: number, enemyPrefix: string): CampaignStage {
  const scale = chapterIndex * 4 + stageIndex;
  const enemyKey = ENEMY_KEYS[stageIndex % ENEMY_KEYS.length]!;
  const rewards = stageRewards(chapterIndex, stageIndex);
  const stage: CampaignStage = {
    id: `campaign-ch${chapterIndex}-st${stageIndex + 1}`,
    chapterIndex,
    stageIndex,
    enemy: {
      nameKey: `campaign.enemies.${enemyPrefix}_${enemyKey}`,
      maxHp: 28 + scale * 7,
      attack: 5 + scale * 2,
      defense: 2 + Math.floor(scale * 0.8),
    },
    ...rewards,
  };
  if (chapterIndex === 1 && stageIndex === chapterOneBossStageIndex) {
    return { ...stage, enemy: { ...stage.enemy, maxHp, attack, defense }, boss: chapterOneBoss };
  }
  return stage;
}

function buildChapter(chapterIndex: number): CampaignChapter {
  const meta = CHAPTER_META[chapterIndex - 1]!;
  const stageCount = CAMPAIGN_CHAPTER_STAGE_COUNTS[chapterIndex - 1]!;
  const stages = Array.from({ length: stageCount }, (_, stageIndex) =>
    buildStage(chapterIndex, stageIndex, meta.enemyPrefix),
  );
  return {
    index: chapterIndex,
    id: meta.id,
    stageCount,
    stages,
  };
}

export const CAMPAIGN_CHAPTERS: readonly CampaignChapter[] = [1, 2, 3, 4, 5].map(buildChapter);
export const CHAPTER_ONE_BOSS_STAGE = CAMPAIGN_CHAPTERS[0]!.stages[chapterOneBossStageIndex]!;

export function findCampaignChapter(index: number): CampaignChapter | null {
  return CAMPAIGN_CHAPTERS.find((chapter) => chapter.index === index) ?? null;
}

export function findCampaignStage(chapterIndex: number, stageIndex: number): CampaignStage | null {
  const chapter = findCampaignChapter(chapterIndex);
  return chapter?.stages[stageIndex] ?? null;
}

export function campaignStageCount(chapterIndex: number): number {
  return findCampaignChapter(chapterIndex)?.stageCount ?? 0;
}
