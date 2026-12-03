import type { TFunction } from 'i18next';

import { DomainError } from '@/domain/errors';
import { STAT_KEYS, type CharacterStats } from '@/domain/types';
import { formatNumber } from '@/lib/format';

const ERROR_CODES = [
  'item_unknown',
  'already_owned',
  'gold_short',
  'not_owned',
  'slot_mismatch',
  'already_equipped',
  'nothing_equipped',
  'slot_invalid',
] as const;

export function formatStatBonuses(bonuses: CharacterStats, t: TFunction): string {
  const parts = STAT_KEYS.flatMap((key) => {
    const amount = bonuses[key];
    if (amount <= 0) {
      return [];
    }
    return [t('equipment.bonus', { value: formatNumber(amount), stat: t(`stats.abbr.${key}`) })];
  });
  return parts.join(' · ');
}

export function equipmentErrorMessage(error: unknown, t: TFunction): string {
  if (error instanceof DomainError && (ERROR_CODES as readonly string[]).includes(error.message)) {
    return t(`equipment.errors.${error.message}`);
  }
  return t('notifications.saveFailed');
}
