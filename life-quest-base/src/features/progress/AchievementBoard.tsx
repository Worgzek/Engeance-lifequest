import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Panel } from '@/components/ui/Panel';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import type { AchievementProgress } from '@/domain/services/achievementService';
import { requirementTarget } from '@/domain/services/achievementService';
import type { UnlockedAchievement } from '@/domain/types';
import { requirementLabel, rewardLabel, unlockDate } from '@/features/progress/achievementText';
import { formatNumber } from '@/lib/format';
import { colors, spacing } from '@/theme';

interface AchievementBoardProps {
  progress: readonly AchievementProgress[];
  unlocked: readonly UnlockedAchievement[];
  recent: readonly UnlockedAchievement[];
}

export function AchievementBoard({ progress, unlocked, recent }: AchievementBoardProps) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const unlockedByMilestone = new Map(unlocked.map((entry) => [entry.milestoneId, entry]));

  return (
    <View style={styles.section}>
      <SectionHeader title={t('achievements.recent')} />
      {recent.length === 0 ? (
        <AppText variant="caption">{t('achievements.recentEmpty')}</AppText>
      ) : (
        recent.map((entry) => (
          <Panel key={entry.milestoneId}>
            <AppText variant="heading">{t(`achievements.items.${entry.achievementId}.title`)}</AppText>
            <AppText variant="caption">
              {t('achievements.tier', { tier: formatNumber(tierNumber(progress, entry)) })}
              {' · '}
              {unlockDate(entry)}
            </AppText>
            <AppText variant="caption" color={colors.gold}>
              {grantedLabel(entry, t)}
            </AppText>
          </Panel>
        ))
      )}

      <SectionHeader title={t('progress.achievements')} />
      {progress.map((entry) => {
        const selected = selectedId === entry.achievement.id;
        const target = entry.next ? requirementTarget(entry.next.requirement) : null;
        const opened = entry.milestones.some((tier) => tier.unlocked);
        const status = entry.complete ? t('achievements.complete') : opened ? t('achievements.open') : t('achievements.sealed');
        return (
          <Panel key={entry.achievement.id}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: selected }}
              onPress={() => setSelectedId(selected ? null : entry.achievement.id)}
              style={({ pressed }) => [styles.header, pressed ? styles.pressed : null]}
            >
              <Ionicons
                name={entry.achievement.icon as keyof typeof Ionicons.glyphMap}
                size={22}
                color={entry.complete ? colors.goldBright : colors.gold}
              />
              <View style={styles.titleBlock}>
                <AppText variant="heading">{t(`achievements.items.${entry.achievement.id}.title`)}</AppText>
                <AppText variant="caption">{t(`achievements.categories.${entry.achievement.category}`)}</AppText>
              </View>
              <AppText variant="label" color={opened ? colors.sage : colors.faint}>
                {status}
              </AppText>
            </Pressable>
            <AppText variant="caption">{t(`achievements.items.${entry.achievement.id}.description`)}</AppText>
            {entry.next && target !== null ? (
              <>
                <ProgressBar value={entry.progress} max={target} />
                <AppText variant="caption">
                  {t('achievements.progress', {
                    current: formatNumber(entry.progress),
                    required: formatNumber(target),
                  })}
                </AppText>
                <AppText variant="caption">{requirementLabel(entry.next.requirement, t)}</AppText>
                <AppText variant="caption" color={colors.gold}>
                  {t('achievements.preview', {
                    reward: rewardLabel(entry.next.reward.gold, entry.next.reward.experience, t),
                  })}
                </AppText>
              </>
            ) : (
              <AppText variant="caption" color={colors.sage}>
                {t('achievements.complete')}
              </AppText>
            )}
            {selected ? (
              <View style={styles.detail}>
                {entry.milestones.map((tier, index) => {
                  const record = unlockedByMilestone.get(tier.milestone.id) ?? null;
                  return (
                    <View key={tier.milestone.id} style={styles.tier}>
                      <AppText variant="label">
                        {t('achievements.tier', { tier: formatNumber(index + 1) })}
                        {' · '}
                        {record ? t('achievements.open') : t('achievements.sealed')}
                      </AppText>
                      <AppText variant="caption">{requirementLabel(tier.milestone.requirement, t)}</AppText>
                      {record ? (
                        <>
                          <AppText variant="caption">{unlockDate(record)}</AppText>
                          <AppText variant="caption" color={colors.gold}>
                            {grantedLabel(record, t)}
                          </AppText>
                        </>
                      ) : (
                        <AppText variant="caption" color={colors.gold}>
                          {t('achievements.preview', {
                            reward: rewardLabel(tier.milestone.reward.gold, tier.milestone.reward.experience, t),
                          })}
                        </AppText>
                      )}
                    </View>
                  );
                })}
              </View>
            ) : null}
          </Panel>
        );
      })}
    </View>
  );
}

function tierNumber(progress: readonly AchievementProgress[], entry: UnlockedAchievement): number {
  const achievement = progress.find((item) => item.achievement.id === entry.achievementId);
  const index = achievement?.milestones.findIndex((tier) => tier.milestone.id === entry.milestoneId) ?? 0;
  return index >= 0 ? index + 1 : 1;
}

function grantedLabel(entry: UnlockedAchievement, t: ReturnType<typeof useTranslation>['t']): string {
  if (entry.goldAwarded === 0 && entry.experienceAwarded === 0) {
    return t('achievements.legacyReward');
  }
  return rewardLabel(entry.goldAwarded, entry.experienceAwarded, t);
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
  },
  pressed: {
    opacity: 0.72,
  },
  titleBlock: {
    flex: 1,
    flexShrink: 1,
    gap: spacing.xs,
  },
  detail: {
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: spacing.md,
  },
  tier: {
    gap: spacing.xs,
  },
});
