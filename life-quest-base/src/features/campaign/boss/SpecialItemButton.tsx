import { useEffect } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, type ImageStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { BOSS_UI_ASSETS } from '@/features/campaign/boss/bossAssets';
import { colors, layout, radius, spacing } from '@/theme';

interface SpecialItemButtonProps {
  name: string;
  description: string;
  charges: number;
  highlight: boolean;
  icon?: 'scroll' | 'pouch';
  badgeText?: string;
  disabled?: boolean;
  onPress: () => void;
}

const WEB_PIXEL_STYLE =
  Platform.OS === 'web'
    ? ({ imageRendering: 'pixelated' } as unknown as ImageStyle)
    : undefined;

export function SpecialItemButton({
  name,
  description,
  charges,
  highlight,
  icon = 'scroll',
  badgeText,
  disabled = false,
  onPress,
}: SpecialItemButtonProps) {
  const { t } = useTranslation();
  const glowScale = useSharedValue(1);
  const canUse = charges > 0 && !disabled;

  useEffect(() => {
    if (!canUse || !highlight) {
      glowScale.value = 1;
      return;
    }
    glowScale.value = withRepeat(
      withSequence(
        withTiming(1.03, { duration: 550, reduceMotion: ReduceMotion.Never }),
        withTiming(1, { duration: 550, reduceMotion: ReduceMotion.Never }),
      ),
      -1,
      true,
      undefined,
      ReduceMotion.Never,
    );
  }, [canUse, highlight, glowScale]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glowScale.value }],
  }));

  return (
    <Animated.View style={pulseStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !canUse }}
        disabled={!canUse}
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          canUse && highlight ? styles.cardHighlight : styles.cardDefault,
          !canUse ? styles.cardDisabled : null,
          pressed && canUse ? styles.cardPressed : null,
        ]}
      >
        <View style={styles.iconBox}>
          <Image
            source={icon === 'pouch' ? BOSS_UI_ASSETS.lootPouch : BOSS_UI_ASSETS.counterScroll}
            resizeMode="contain"
            style={[styles.icon, WEB_PIXEL_STYLE]}
          />
        </View>
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <AppText variant="label" color={canUse ? colors.goldBright : colors.muted}>
              {name}
            </AppText>
            <View style={[styles.badge, canUse ? styles.badgeActive : styles.badgeUsed]}>
              <AppText variant="caption" color={canUse ? colors.ink : colors.muted}>
                {badgeText ??
                  (charges > 0 ? t('campaign.boss.combat.badgeReady') : t('campaign.boss.combat.badgeUsed'))}
              </AppText>
            </View>
          </View>
          <AppText variant="caption" color={canUse ? colors.parchment : colors.faint}>
            {description}
          </AppText>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: layout.touchTarget + 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xs,
    borderWidth: 2,
  },
  cardHighlight: {
    backgroundColor: '#2B2111',
    borderColor: '#F2C14E',
  },
  cardDefault: {
    backgroundColor: colors.surface,
    borderColor: colors.goldDeep,
  },
  cardPressed: {
    backgroundColor: '#3B2C16',
  },
  cardDisabled: {
    backgroundColor: colors.track,
    borderColor: colors.line,
    opacity: 0.65,
  },
  iconBox: {
    width: 44,
    height: 44,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 34,
    height: 30,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 1,
    borderRadius: radius.xs,
  },
  badgeActive: {
    backgroundColor: '#F2C14E',
  },
  badgeUsed: {
    backgroundColor: colors.surfaceMuted,
  },
});
