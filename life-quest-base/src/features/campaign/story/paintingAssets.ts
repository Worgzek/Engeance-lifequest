import type { ImageSourcePropType } from 'react-native';

export const PAINTING_ASSETS = {
  unfinished: require('../../../../assets/painted/unfinished.png') as ImageSourcePropType,
  afterBoss1: require('../../../../assets/painted/after_boss_1.png') as ImageSourcePropType,
  afterBoss12: require('../../../../assets/painted/after_boss_1_2.png') as ImageSourcePropType,
  afterBoss123: require('../../../../assets/painted/after_boss_1_2_3.png') as ImageSourcePropType,
  pieces: {
    1: require('../../../../assets/painted/boss_1.png') as ImageSourcePropType,
    2: require('../../../../assets/painted/boss_2.png') as ImageSourcePropType,
    3: require('../../../../assets/painted/boss_3.png') as ImageSourcePropType,
  } as Record<number, ImageSourcePropType>,
} as const;

export const PAINTING_ASPECT_RATIO = 1678 / 937;
export const TOTAL_PAINTING_FRAGMENTS = 5;
export const ACTIVE_PAINTING_CHAPTERS = [1, 2, 3] as const;

export function getUnlockedPaintingChapters(
  progressChapterIndex: number,
  demoUnlockedChapters: readonly number[] = [],
): number[] {
  const unlocked = new Set<number>(demoUnlockedChapters);
  for (const ch of ACTIVE_PAINTING_CHAPTERS) {
    if (progressChapterIndex > ch) {
      unlocked.add(ch);
    }
  }
  return ACTIVE_PAINTING_CHAPTERS.filter((ch) => unlocked.has(ch));
}
