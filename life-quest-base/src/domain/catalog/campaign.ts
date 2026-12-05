import {
  CAMPAIGN_CHAPTER_STAGE_COUNTS,
  CHAPTER_ONE_BOSS_TUNING,
  CHAPTER_THREE_BOSS_TUNING,
  CHAPTER_THREE_ENEMY_TUNING,
  CHAPTER_TWO_BOSS_TUNING,
  CHAPTER_TWO_ENEMY_TUNING,
} from '@/domain/rules';
import { campaignBossConfigSchema, campaignSwampBossConfigSchema, campaignTempleBossConfigSchema } from '@/domain/schemas';
import { DomainError } from '@/domain/errors';
import type {
  CampaignChapter, CampaignProgress, CampaignShieldBossConfig, CampaignStage, CampaignSwampBossConfig,
  CampaignTempleBossConfig,
} from '@/domain/types';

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
const chapterOneBoss: CampaignShieldBossConfig = campaignBossConfigSchema.refine(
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

const chapterTwoBossStageIndex = CAMPAIGN_CHAPTER_STAGE_COUNTS[1] - 1;
const { enemy: templeBossStats, ...templeBossRules } = CHAPTER_TWO_BOSS_TUNING;
const chapterTwoBoss: CampaignTempleBossConfig = campaignTempleBossConfigSchema.refine(
  ({ storyItems }) => storyItems.every(({ sourceStageIndex }) => sourceStageIndex < chapterTwoBossStageIndex),
  'Story items must be earned in a stage before the Boss.',
).parse({
  mechanic: 'poison-quicksand',
  ...templeBossRules,
  storyItems: [
    { id: 'ch2-leather-pouch', sourceStageIndex: 4, effect: 'cleanse-poison' },
    { id: 'ch2-golden-key', sourceStageIndex: 8, effect: 'unlock-entry' },
  ],
});

const chapterThreeBossStageIndex = CAMPAIGN_CHAPTER_STAGE_COUNTS[2] - 1;
const { enemy: swampBossStats, ...swampBossRules } = CHAPTER_THREE_BOSS_TUNING;
export const SWAMP_CHARM_ID = 'ch3-swamp-charm';
const chapterThreeBoss: CampaignSwampBossConfig = campaignSwampBossConfigSchema.refine(
  ({ storyItems }) => storyItems.every(({ sourceStageIndex }) => sourceStageIndex < chapterThreeBossStageIndex),
  'Story items must be earned in a stage before the Boss.',
).parse({
  mechanic: 'slime-poison',
  ...swampBossRules,
  storyItems: [{ id: SWAMP_CHARM_ID, sourceStageIndex: 9, effect: 'cleanse-poison' }],
});

type StageOverride = Pick<CampaignStage, 'boss' | 'encounterKey' | 'mapKey'> &
  { enemy: Partial<CampaignStage['enemy']> };

function encounterStage(
  encounterKey: NonNullable<CampaignStage['encounterKey']>,
  mapKey: NonNullable<CampaignStage['mapKey']>,
  [maxHp, attack, defense]: readonly [number, number, number],
): StageOverride {
  return { encounterKey, mapKey, enemy: { nameKey: `campaign.enemies.${encounterKey}`, maxHp, attack, defense } };
}

function chapterTwoStage(
  encounterKey: NonNullable<CampaignStage['encounterKey']>,
  stats: readonly [number, number, number],
): StageOverride {
  return encounterStage(encounterKey, encounterKey === 'temple_boss' ? 'ancient_temple' : 'desert', stats);
}

const swampStages = CHAPTER_THREE_ENEMY_TUNING.map((stats, index) => {
  const encounter = index === 4 || index === 9 ? 'tree_mini_boss' : index >= 10 ? 'strong_frogfolk' : 'frogfolk';
  return encounterStage(encounter, 'swamp', stats);
});

const STAGE_OVERRIDES: Partial<Record<number, Partial<Record<number, StageOverride>>>> = {
  1: {
    [chapterOneBossStageIndex]: { enemy: { maxHp, attack, defense }, boss: chapterOneBoss },
  },
  2: {
    0: chapterTwoStage('mummy', CHAPTER_TWO_ENEMY_TUNING[0]),
    1: chapterTwoStage('mummy', CHAPTER_TWO_ENEMY_TUNING[1]),
    2: chapterTwoStage('scorpion', CHAPTER_TWO_ENEMY_TUNING[2]),
    3: chapterTwoStage('mummy', CHAPTER_TWO_ENEMY_TUNING[3]),
    4: chapterTwoStage('elite_scorpion', CHAPTER_TWO_ENEMY_TUNING[4]),
    5: chapterTwoStage('mummy', CHAPTER_TWO_ENEMY_TUNING[5]),
    6: chapterTwoStage('scorpion', CHAPTER_TWO_ENEMY_TUNING[6]),
    7: chapterTwoStage('scorpion', CHAPTER_TWO_ENEMY_TUNING[7]),
    8: chapterTwoStage('temple_guardian_mummy', CHAPTER_TWO_ENEMY_TUNING[8]),
    [chapterTwoBossStageIndex]: { ...chapterTwoStage('temple_boss', templeBossStats), boss: chapterTwoBoss },
  },
  3: {
    ...swampStages,
    [chapterThreeBossStageIndex]: {
      ...encounterStage('frog_emperor', 'swamp_boss_arena', swampBossStats),
      boss: chapterThreeBoss,
    },
  },
};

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
  const { enemy, ...stageOverrides } = STAGE_OVERRIDES[chapterIndex]?.[stageIndex] ?? {};
  return {
    id: `campaign-ch${chapterIndex}-st${stageIndex + 1}`,
    chapterIndex,
    stageIndex,
    enemy: {
      nameKey: `campaign.enemies.${enemyPrefix}_${enemyKey}`,
      maxHp: 28 + scale * 7,
      attack: 5 + scale * 2,
      defense: 2 + Math.floor(scale * 0.8),
      ...enemy,
    },
    ...rewards,
    ...stageOverrides,
  };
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

export function findCampaignBossStage(chapterIndex: number): CampaignStage | null {
  return findCampaignChapter(chapterIndex)?.stages.find((stage) => stage.boss) ?? null;
}

export function getCampaignStageStoryItems({ chapterIndex, stageIndex }: CampaignStage) {
  const items = findCampaignBossStage(chapterIndex)?.boss?.storyItems ?? [];
  return items.filter((item) => item.sourceStageIndex === stageIndex);
}

function campaignCursorChapter(progress: CampaignProgress): CampaignChapter | null {
  const chapter = findCampaignChapter(progress.chapterIndex);
  return chapter && Number.isInteger(progress.stagesCleared) &&
    progress.stagesCleared >= 0 && progress.stagesCleared <= chapter.stageCount ? chapter : null;
}

export function normalizeCampaignProgress(progress: CampaignProgress): CampaignProgress {
  const chapter = campaignCursorChapter(progress);
  if (!chapter) throw new DomainError('campaign_progress_invalid');
  // Older cursors can still point just past the chapter's last stage.
  if (progress.stagesCleared === chapter.stageCount && findCampaignChapter(chapter.index + 1)) {
    return { ...progress, chapterIndex: chapter.index + 1, stagesCleared: 0 };
  }
  return progress;
}

export function hasClearedCampaignStage(progress: CampaignProgress, chapterIndex: number, stageIndex: number): boolean {
  return campaignCursorChapter(progress) !== null && (progress.chapterIndex > chapterIndex ||
    (progress.chapterIndex === chapterIndex && progress.stagesCleared > stageIndex));
}

export function campaignStageCount(chapterIndex: number): number {
  return findCampaignChapter(chapterIndex)?.stageCount ?? 0;
}
