import { colors } from '@/theme';
import type { ItemRarity } from '@/domain/types';

export const RARITY_COLOR: Record<ItemRarity, string> = {
  common: colors.muted,
  uncommon: colors.sage,
  rare: colors.parchment,
  epic: colors.gold,
  legendary: colors.goldBright,
};
