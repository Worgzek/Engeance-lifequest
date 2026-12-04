import { useEffect } from 'react';
import { Image, Platform, StyleSheet, View, type ImageStyle } from 'react-native';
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
import { ProgressBar } from '@/components/ui/ProgressBar';
import { BOSS_UI_ASSETS } from '@/features/campaign/boss/bossAssets';
import type { BossPhase } from '@/features/campaign/boss/bossStateAdapter';
import { colors, radius, spacing } from '@/theme';

interface BossHudProps {
  bossName: string;
  hp: number;
  maxHp: number;
  phase: BossPhase;
  hasBoss: boolean;
  isShielded: boolean;
  enrageState?: 'inactive' | 'active' | 'suppressed';
  cultistAlive: number;
  cultistTotal: number;
}

const WEB_PIXEL_STYLE =
  Platform.OS === 'web'
    ? ({ imageRendering: 'pixelated' } as unknown as ImageStyle)
    : undefined;

/** Exact pixel bounds of the 9 red segments inside boss_health_bar_full.png (403x93). */
const FILL_LEFT_PCT = (83 / 403) * 100;
const FILL_WIDTH_PCT = (309 / 403) * 100;
const FILL_TOP_PCT = (39 / 93) * 100;
const FILL_HEIGHT_PCT = (22 / 93) * 100;

export function BossHud({
  bossName,
  hp,
  maxHp,
  phase,
  hasBoss,
  isShielded,
  enrageState = 'inactive',
  cultistAlive,
  cultistTotal,
}: BossHudProps) {
  const { t } = useTranslation();
  const ratio = maxHp <= 0 ? 0 : Math.max(0, Math.min(1, hp / maxHp));
  const missingRatio = useSharedValue(1 - ratio);
  const badgePulse = useSharedValue(1);

  useEffect(() => {
    const target = 1 - ratio;
    missingRatio.value = withTiming(target, {
      duration: 280,
      reduceMotion: ReduceMotion.Never,
    });
  }, [missingRatio, ratio]);

  useEffect(() => {
    if (isShielded || enrageState === 'active') {
      badgePulse.value = withRepeat(
        withSequence(
          withTiming(0.76, { duration: 600, reduceMotion: ReduceMotion.Never }),
          withTiming(1, { duration: 600, reduceMotion: ReduceMotion.Never }),
        ),
        -1,
        true,
        undefined,
        ReduceMotion.Never,
      );
    } else {
      badgePulse.value = withTiming(1, { duration: 200, reduceMotion: ReduceMotion.Never });
    }
  }, [badgePulse, isShielded, enrageState]);

  const maskAnimatedStyle = useAnimatedStyle(() => ({
    width: `${missingRatio.value * FILL_WIDTH_PCT}%`,
  }));

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    opacity: badgePulse.value,
  }));

  const isEnragedPhase = phase === 2 || phase === 'transition_p2';
  const phaseText = !hasBoss
    ? t('campaign.boss.hud.cultistPhase', {
        alive: String(cultistAlive),
        total: String(cultistTotal),
      })
    : phase === 'transition_p2'
      ? t('campaign.boss.hud.transitionP2')
      : isEnragedPhase
        ? enrageState === 'suppressed'
          ? t('campaign.boss.hud.phase2Suppressed')
          : t('campaign.boss.hud.phase2Enraged')
        : isShielded
          ? t('campaign.boss.hud.phase1Shielded')
          : t('campaign.boss.hud.phase1Broken');

  const getBossStatusText = (): string | null => {
    if (isShielded) {
      return t('campaign.boss.hud.hintShielded');
    }
    if (enrageState === 'active') {
      return t('campaign.boss.hud.hintEnraged');
    }
    if (enrageState === 'suppressed') {
      return t('campaign.boss.hud.hintSuppressed');
    }
    if (phase === 1 && !isShielded) {
      return t('campaign.boss.hud.hintBroken');
    }
    return null;
  };

  const statusText = hasBoss ? getBossStatusText() : null;
  const isDangerHeader = isEnragedPhase && enrageState === 'active';

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <AppText variant="heading" color={colors.ivory}>
            {bossName}
          </AppText>
          <AppText variant="caption" color={isDangerHeader ? colors.danger : colors.gold}>
            {phaseText}
          </AppText>
        </View>
        <View style={styles.hpReadout}>
          <AppText variant="label" color={colors.ivory}>
            {hp} / {maxHp} HP
          </AppText>
        </View>
      </View>

      {hasBoss ? (
        <View style={styles.barFrame}>
          <Image
            source={BOSS_UI_ASSETS.healthBarFull}
            resizeMode="stretch"
            style={[styles.barImage, WEB_PIXEL_STYLE]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.hpDepletedMask,
              {
                right: `${100 - (FILL_LEFT_PCT + FILL_WIDTH_PCT)}%`,
                top: `${FILL_TOP_PCT}%`,
                height: `${FILL_HEIGHT_PCT}%`,
              },
              maskAnimatedStyle,
            ]}
          />
        </View>
      ) : (
        <View style={styles.cultistHudRow}>
          <View style={styles.cultistAvatarBox}>
            <Image
              source={BOSS_UI_ASSETS.cultistAvatar}
              resizeMode="contain"
              style={[styles.cultistAvatarImg, WEB_PIXEL_STYLE]}
            />
          </View>
          <View style={styles.cultistBarWrap}>
            <ProgressBar value={hp} max={maxHp} fill={colors.danger} />
            <AppText variant="caption" color={colors.parchmentDim}>
              {t('campaign.boss.hud.cultistSub', {
                alive: String(cultistAlive),
                total: String(cultistTotal),
              })}
            </AppText>
          </View>
        </View>
      )}

      {statusText ? (
        <Animated.View
          style={[
            styles.statusPill,
            isShielded
              ? styles.shieldUnlockReady
              : enrageState === 'active'
                ? styles.shieldBroken
                : styles.phaseNormal,
            badgeAnimatedStyle,
          ]}
        >
          <AppText variant="caption" color={isShielded ? colors.goldBright : colors.ivory}>
            {statusText}
          </AppText>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  titleBlock: {
    flexShrink: 1,
  },
  hpReadout: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
  },
  barFrame: {
    position: 'relative',
    width: '100%',
    maxWidth: 440,
    aspectRatio: 403 / 93,
    alignSelf: 'center',
  },
  barImage: {
    width: '100%',
    height: '100%',
  },
  hpDepletedMask: {
    position: 'absolute',
    backgroundColor: '#161110',
  },
  cultistHudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
    padding: spacing.sm,
    maxWidth: 460,
    alignSelf: 'center',
    width: '100%',
  },
  cultistAvatarBox: {
    width: 48,
    height: 48,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.goldDeep,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cultistAvatarImg: {
    width: 36,
    height: 44,
  },
  cultistBarWrap: {
    flex: 1,
    gap: 4,
  },
  statusPill: {
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
    borderWidth: 1,
  },
  phaseNormal: {
    backgroundColor: colors.surface,
    borderColor: colors.lineStrong,
  },
  shieldUnlockReady: {
    backgroundColor: '#3D2B0D',
    borderColor: '#FFE066',
  },
  shieldBroken: {
    backgroundColor: '#4A1B17',
    borderColor: '#E86A5A',
  },
});
