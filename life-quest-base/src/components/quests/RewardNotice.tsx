import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { SoftFade } from '@/components/ui/SoftFade';
import { questTitle } from '@/features/quests/questText';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { formatNumber } from '@/lib/format';
import { useRewardNoticeStore } from '@/stores/rewardNoticeStore';
import { colors, spacing } from '@/theme';

const READABLE_DELAY_MS = 450;

export function RewardNotice() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isMobile } = useLayoutMode();
  const notice = useRewardNoticeStore((state) => state.notice);
  const dismiss = useRewardNoticeStore((state) => state.dismiss);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!notice) {
      setReady(false);
      return;
    }
    setReady(false);
    const timer = setTimeout(() => {
      setReady(true);
    }, READABLE_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [notice]);

  if (!notice || pathname.startsWith('/onboarding')) {
    return null;
  }

  const completion = notice.source === 'quest' ? notice.completion : null;
  const points = formatNumber(notice.pointsEarned);
  const levelMessage =
    notice.levelsGained > 1
      ? t('character.levelUpMany', { count: formatNumber(notice.levelsGained), points })
      : t('character.levelUpSingle', { points });

  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <Pressable accessibilityElementsHidden importantForAccessibility="no" style={styles.backdrop} />
      <SoftFade
        key={`${notice.source}-${notice.level}-${notice.milestones.map((item) => item.milestoneId).join('-')}`}
        rise={isMobile ? 16 : 8}
        style={[
          styles.frame,
          isMobile ? styles.sheet : styles.dialog,
          isMobile ? { paddingBottom: Math.max(insets.bottom, spacing.lg) } : null,
        ]}
      >
        <Panel style={styles.panel}>
          {completion && notice.source === 'quest' ? (
            <>
              <AppText variant="label">{t('quests.notice.title')}</AppText>
              <AppText variant="heading">{questTitle(notice.quest, t)}</AppText>
              <RewardLine label={t('quests.notice.base')} value={t('quests.notice.exp', { exp: formatNumber(completion.baseExperience) })} />
              {completion.bonusLines.map((line, index) => (
                <RewardLine
                  key={`${completion.id}-${line.skillId}-${index}`}
                  label={t(`skills.${line.skillId}.name`)}
                  tone="bonus"
                  value={t('quests.notice.bonus', { exp: formatNumber(line.experience) })}
                />
              ))}
              <View style={styles.total}>
                <RewardLine
                  label={t('quests.notice.total')}
                  tone="total"
                  value={t('quests.notice.exp', { exp: formatNumber(completion.experienceAwarded) })}
                />
                <RewardLine
                  label={t('quests.notice.gold')}
                  value={t('quests.notice.goldValue', {
                    gold: formatNumber(completion.goldAwarded),
                    goldLabel: t('common.gold'),
                  })}
                />
              </View>
            </>
          ) : (
            <AppText variant="label">{t('achievements.noticeTitle')}</AppText>
          )}
          {notice.milestones.length > 0 ? (
            <View style={styles.total}>
              <AppText variant="label">{t('achievements.noticeSection')}</AppText>
              {notice.milestones.map((grant) => (
                <RewardLine
                  key={grant.milestoneId}
                  label={t('achievements.noticeLine', {
                    name: t(`achievements.items.${grant.achievementId}.title`),
                    tier: formatNumber(grant.tier),
                  })}
                  value={t('achievements.noticeReward', {
                    gold: formatNumber(grant.gold),
                    exp: formatNumber(grant.experience),
                  })}
                />
              ))}
            </View>
          ) : null}
          {notice.levelsGained > 0 ? (
            <View style={styles.level}>
              <AppText variant="label">{t('character.levelUpTitle', { level: formatNumber(notice.level) })}</AppText>
              <AppText variant="caption">{levelMessage}</AppText>
            </View>
          ) : null}
          <View style={styles.actions}>
            <Button disabled={!ready} label={t('quests.notice.continue')} onPress={dismiss} />
            {notice.levelsGained > 0 ? (
              <Button
                disabled={!ready}
                label={t('character.levelUpAction')}
                onPress={() => {
                  dismiss();
                  router.push('/character');
                }}
                tone="secondary"
              />
            ) : null}
          </View>
        </Panel>
      </SoftFade>
    </View>
  );
}

function RewardLine({
  label,
  value,
  tone = 'plain',
}: {
  label: string;
  value: string;
  tone?: 'plain' | 'bonus' | 'total';
}) {
  const valueColor = tone === 'total' ? colors.goldBright : tone === 'bonus' ? colors.gold : colors.parchment;
  return (
    <View style={styles.line}>
      <AppText variant={tone === 'total' ? 'heading' : 'caption'} color={tone === 'bonus' ? colors.gold : colors.parchment} style={styles.lineLabel}>
        {label}
      </AppText>
      <AppText variant={tone === 'total' ? 'stat' : 'caption'} color={valueColor}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(8, 7, 5, 0.72)',
  },
  frame: {
    paddingHorizontal: spacing.lg,
  },
  sheet: {
    paddingTop: spacing.lg,
  },
  dialog: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  panel: {
    width: '100%',
    maxWidth: 440,
    borderColor: colors.lineStrong,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  lineLabel: {
    flex: 1,
  },
  total: {
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: spacing.sm,
  },
  level: {
    gap: spacing.xs,
  },
  actions: {
    gap: spacing.sm,
  },
});
