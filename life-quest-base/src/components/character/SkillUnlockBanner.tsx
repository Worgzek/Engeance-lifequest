import { usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SoftFade } from '@/components/ui/SoftFade';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { useSkillNoticeStore } from '@/stores/skillStore';
import { colors, spacing } from '@/theme';

export function SkillUnlockBanner() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const skillIds = useSkillNoticeStore((state) => state.skillIds);
  const dismiss = useSkillNoticeStore((state) => state.dismiss);

  if (skillIds.length === 0 || pathname.startsWith('/onboarding')) {
    return null;
  }

  const names = skillIds.map((id) => t(`skills.${id}.name`)).join(', ');
  const message =
    skillIds.length === 1
      ? t('character.skillUnlockOne', { name: names })
      : t('character.skillUnlockMany', { names });

  return (
    <SoftFade rise={8}>
      <View accessibilityLiveRegion="polite">
        <Panel style={styles.panel}>
          <AppText variant="label">{t('character.skillUnlockTitle')}</AppText>
          <AppText variant="body">{message}</AppText>
          <View style={styles.actions}>
            <Button label={t('character.skillUnlockDismiss')} tone="secondary" onPress={dismiss} />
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
