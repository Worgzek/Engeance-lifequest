import { usePathname, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SoftFade } from '@/components/ui/SoftFade';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { formatNumber } from '@/lib/format';
import { useLevelUpStore } from '@/stores/levelUpStore';
import { colors, spacing } from '@/theme';

export function LevelUpBanner() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();
  const notice = useLevelUpStore((state) => state.notice);
  const dismiss = useLevelUpStore((state) => state.dismiss);

  if (!notice || pathname.startsWith('/onboarding')) {
    return null;
  }

  const points = formatNumber(notice.pointsEarned);
  const message =
    notice.levelsGained > 1
      ? t('character.levelUpMany', { count: formatNumber(notice.levelsGained), points })
      : t('character.levelUpSingle', { points });

  return (
    <SoftFade rise={8}>
      <View accessibilityLiveRegion="polite">
        <Panel style={styles.panel}>
          <AppText variant="label">{t('character.levelUpTitle', { level: notice.level })}</AppText>
          <AppText variant="body">{message}</AppText>
          <View style={styles.actions}>
            <Button
              label={t('character.levelUpAction')}
              onPress={() => {
                dismiss();
                router.push('/character');
              }}
            />
            <Button label={t('character.levelUpDismiss')} tone="secondary" onPress={dismiss} />
          </View>
        </Panel>
      </View>
    </SoftFade>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderColor: colors.lineStrong,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
