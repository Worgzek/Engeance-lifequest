import { findCampaignBossStage, hasClearedCampaignStage } from '@/domain/catalog/campaign';
import type { CampaignProgress } from '@/domain/types';

export const CAMPAIGN_STORY_FRAGMENTS = [
  { id: 'the-keeper-of-the-keys', chapterIndex: 1, bossName: 'Garron', localeKey: 'campaign.painting.fragments.f1', artwork: 'boss_1.png' },
  { id: 'the-one-who-traded-a-name', chapterIndex: 2, bossName: 'Zahir', localeKey: 'campaign.painting.fragments.f2', artwork: 'boss_2.png' },
  { id: 'the-borrowed-crown', chapterIndex: 3, bossName: 'Pip', localeKey: 'campaign.painting.fragments.f3', artwork: 'boss_3.png' },
] as const;

export const CAMPAIGN_STORY_PAINTINGS = [
  'unfinished.png',
  'after_boss_1.png',
  'after_boss_1_2.png',
  'after_boss_1_2_3.png',
] as const;

export interface CampaignStoryProgress {
  readonly fragments: readonly (typeof CAMPAIGN_STORY_FRAGMENTS)[number][];
  readonly artwork: (typeof CAMPAIGN_STORY_PAINTINGS)[number];
}

export function getCampaignStoryProgress(progress: CampaignProgress | null): CampaignStoryProgress {
  const fragments = CAMPAIGN_STORY_FRAGMENTS.filter(({ chapterIndex }) => {
    const boss = findCampaignBossStage(chapterIndex);
    return progress !== null && boss !== null && hasClearedCampaignStage(progress, chapterIndex, boss.stageIndex);
  });
  const artwork = CAMPAIGN_STORY_PAINTINGS[fragments.length] ?? CAMPAIGN_STORY_PAINTINGS[0];
  return { fragments, artwork };
}
