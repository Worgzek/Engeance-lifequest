import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Panel } from '@/components/ui/Panel';
import { Rule } from '@/components/ui/Rule';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DomainError } from '@/domain/errors';
import type { AttributeSpend } from '@/domain/services/characterService';
import { attributeBreakdown, equippedItems } from '@/domain/services/statsService';
import { STAT_KEYS, type Character, type Item, type PlayerInventory, type StatKey } from '@/domain/types';
import { allocateAttributes } from '@/game/commands/allocateAttributes';
import { formatNumber } from '@/lib/format';
import { useSkillStore } from '@/stores/skillStore';
import { colors, spacing } from '@/theme';

function emptySpend(): Record<StatKey, number> {
  return { strength: 0, vitality: 0, intelligence: 0, agility: 0, wisdom: 0 };
}

interface AttributeAllocationProps {
  character: Character;
  inventory: PlayerInventory;
  items: readonly Item[];
}

export function AttributeAllocation({ character, inventory, items }: AttributeAllocationProps) {
  const { t } = useTranslation();
  const skills = useSkillStore((state) => state.skills);
  const [staged, setStaged] = useState(emptySpend);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const equipped = equippedItems(inventory, items);
  const selected = STAT_KEYS.reduce((sum, key) => sum + staged[key], 0);
  const remaining = character.unspentStatPoints - selected;

  function change(key: StatKey, delta: number) {
    setSaved(false);
    setError(null);
    setStaged((current) => {
      const nextValue = current[key] + delta;
      if (nextValue < 0) {
        return current;
      }
      const total = STAT_KEYS.reduce((sum, stat) => sum + (stat === key ? nextValue : current[stat]), 0);
      if (total > character.unspentStatPoints) {
        return current;
      }
      return { ...current, [key]: nextValue };
    });
  }

  async function confirm() {
    const spend: AttributeSpend = {};
    for (const key of STAT_KEYS) {
      if (staged[key] > 0) {
        spend[key] = staged[key];
      }
    }
    setBusy(true);
    setError(null);
    try {
      await allocateAttributes(spend);
      setStaged(emptySpend());
      setSaved(true);
    } catch (caught) {
      const code = caught instanceof DomainError ? caught.message : '';
      setError(
        code === 'points_short' || code === 'allocation_invalid'
          ? t(`validation.${code}`)
          : t('notifications.saveFailed'),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t('character.attributes')}
        aside={t('character.unspent', { count: formatNumber(character.unspentStatPoints) })}
      />
      <Panel>
        <AppText variant="caption">{t('character.attributesCaption')}</AppText>
        {STAT_KEYS.map((key) => {
          const breakdown = attributeBreakdown(character, equipped, key, skills);
          const parts = [
            t('character.breakdownBase', { value: formatNumber(breakdown.base) }),
            t('character.breakdownGrown', { value: formatNumber(breakdown.grown) }),
            t('character.breakdownClass', { value: formatNumber(breakdown.classBonus) }),
            t('character.breakdownGear', { value: formatNumber(breakdown.equipment) }),
            t('character.breakdownSkills', { value: formatNumber(breakdown.skills) }),
          ];
          const preview = staged[key] > 0 ? breakdown.effective + staged[key] : null;
          return (
            <View key={key} style={styles.attribute}>
              <Rule />
              <View style={styles.attributeHeader}>
                <View style={styles.attributeCopy}>
                  <AppText variant="heading">
                    {t(`stats.${key}`)} · {t(`stats.abbr.${key}`)}
                  </AppText>
                  <AppText variant="caption">{t(`stats.meaning.${key}`)}</AppText>
                  <AppText variant="caption">{parts.join(' · ')}</AppText>
                </View>
                <View style={styles.value}>
                  <AppText variant="stat">{formatNumber(breakdown.effective)}</AppText>
                  {preview !== null ? (
                    <AppText variant="caption" color={colors.goldBright}>
                      {t('character.preview', {
                        from: formatNumber(breakdown.effective),
                        to: formatNumber(preview),
                      })}
                    </AppText>
                  ) : null}
                </View>
              </View>
              {character.unspentStatPoints > 0 ? (
                <View style={styles.stepper}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('character.removeOne', { name: t(`stats.${key}`) })}
                    disabled={busy || staged[key] === 0}
                    onPress={() => change(key, -1)}
                    style={({ pressed }) => [
                      styles.step,
                      staged[key] === 0 ? styles.stepDisabled : null,
                      pressed && staged[key] > 0 ? styles.stepPressed : null,
                    ]}
                  >
                    <AppText variant="heading">−</AppText>
                  </Pressable>
                  <AppText variant="label">{formatNumber(staged[key])}</AppText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('character.addOne', { name: t(`stats.${key}`) })}
                    disabled={busy || remaining === 0}
                    onPress={() => change(key, 1)}
                    style={({ pressed }) => [
                      styles.step,
                      remaining === 0 ? styles.stepDisabled : null,
                      pressed && remaining > 0 ? styles.stepPressed : null,
                    ]}
                  >
                    <AppText variant="heading">+</AppText>
                  </Pressable>
                </View>
              ) : null}
            </View>
          );
        })}
        {character.unspentStatPoints > 0 ? (
          <View style={styles.confirm}>
            <AppText variant="caption">
              {t('character.selection', {
                selected: formatNumber(selected),
                remaining: formatNumber(remaining),
              })}
            </AppText>
            <Button
              label={t('character.confirmSpend')}
              disabled={busy || selected === 0}
              onPress={() => {
                confirm().catch(() => undefined);
              }}
            />
          </View>
        ) : (
          <EmptyState
            icon="sparkles-outline"
            title={t('character.allocationEmptyTitle')}
            message={t('character.allocationEmptyMessage')}
          />
        )}
        <InlineFeedback message={saved ? t('character.allocationSaved') : null} />
        <InlineFeedback message={error} tone="danger" />
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  attribute: {
    gap: spacing.sm,
  },
  attributeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  attributeCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  value: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  step: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surfaceMuted,
  },
  stepDisabled: {
    opacity: 0.4,
  },
  stepPressed: {
    backgroundColor: colors.surface,
    borderColor: colors.gold,
  },
  confirm: {
    gap: spacing.sm,
  },
});
