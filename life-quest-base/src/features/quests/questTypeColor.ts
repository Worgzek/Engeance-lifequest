import { colors } from '@/theme';
import type { QuestType } from '@/domain/types';

export function questTypeColor(questType: QuestType): string {
  switch (questType) {
    case 'main':
      return colors.goldBright;
    case 'side':
      return colors.parchmentDim;
    case 'daily':
      return colors.sage;
    case 'weekly':
      return colors.gold;
  }
}
