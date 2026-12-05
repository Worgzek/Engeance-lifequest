import type { ImageSourcePropType } from 'react-native';

import type { CAMPAIGN_STORY_PAINTINGS } from '@/domain/catalog/storyFragments';

export const PAINTING_ASSETS = {
  'unfinished.png': require('../../../../assets/painted/unfinished.png') as ImageSourcePropType,
  'after_boss_1.png': require('../../../../assets/painted/after_boss_1.png') as ImageSourcePropType,
  'after_boss_1_2.png': require('../../../../assets/painted/after_boss_1_2.png') as ImageSourcePropType,
  'after_boss_1_2_3.png': require('../../../../assets/painted/after_boss_1_2_3.png') as ImageSourcePropType,
} satisfies Record<(typeof CAMPAIGN_STORY_PAINTINGS)[number], ImageSourcePropType>;

export const PAINTING_ASPECT_RATIO = 1678 / 937;
export const TOTAL_PAINTING_FRAGMENTS = 5;
