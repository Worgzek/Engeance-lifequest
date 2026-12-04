import { useEffect } from 'react';
import { Image, Platform, StyleSheet, View, type ImageStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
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
  counterUnlocked: boolean;
  cultistAlive: number;
  cultistTotal: number;
  isDemo?: boolean;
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
  counterUnlocked,
  cultistAlive,
  cultistTotal,
  isDemo = false,
}: BossHudProps) {
  const ratio = maxHp <= 0 ? 0 : Math.max(0, Math.min(1, hp / maxHp));
  const reducedMotion = useReducedMotion();
  const missingRatio = useSharedValue(1 - ratio);
  const badgePulse = useSharedValue(1);

  useEffect(() => {
    const target = 1 - ratio;
    missingRatio.value = reducedMotion ? target : withTiming(target, { duration: 280 });
  }, [missingRatio, ratio, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      badgePulse.value = 1;
      return;
    }
    if (isShielded || enrageState === 'active') {
      badgePulse.value = withRepeat(
        withSequence(withTiming(0.76, { duration: 600 }), withTiming(1, { duration: 600 })),
        -1,
        true,
      );
    } else {
      badgePulse.value = withTiming(1, { duration: 200 });
    }
  }, [badgePulse, isShielded, enrageState, reducedMotion]);

  const maskAnimatedStyle = useAnimatedStyle(() => ({
    width: `${missingRatio.value * FILL_WIDTH_PCT}%`,
  }));

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    opacity: badgePulse.value,
  }));

  const isEnragedPhase = !isDemo && (phase === 2 || phase === 'transition_p2');
  const phaseText = !hasBoss
    ? `QUÁI MINI · CÒN ${cultistAlive}/${cultistTotal} TÍN ĐỒ`
    : !isDemo
      ? isEnragedPhase
        ? enrageState === 'suppressed'
          ? 'PHASE 2 · CUỒNG NỘ ĐÃ BỊ KIỀM CHẾ'
          : 'PHASE 2 · BOSS CUỒNG NỘ'
        : isShielded
          ? 'PHASE 1 · HỘ THUẪN CỔ ĐANG BẬT'
          : 'PHASE 1 · KHIÊN ĐÃ VỠ'
      : phase === 3
        ? 'PHASE 3 · CUỒNG NỘ HỎA NGỤC (ĐÃ VỠ KHIÊN)'
        : phase === 'transition_p3'
          ? 'CHUYỂN PHASE 3...'
          : phase === 2
            ? 'PHASE 2 · HỘ THUẪN CỔ ĐANG BẬT'
            : phase === 'transition_p2'
              ? 'CHUYỂN PHASE 2...'
              : 'PHASE 1 · BÌNH THƯỜNG';

  const getBossStatusText = (): string | null => {
    if (!isDemo) {
      if (isShielded) {
        return '🛡️ Khiên hấp thụ 50% sát thương · Dùng vật phẩm khắc chế để phá khiên!';
      }
      if (enrageState === 'active') {
        return '🔥 Boss đã nổi cuồng nộ (+5 ATK)! Dùng vật phẩm để kiềm chế!';
      }
      if (enrageState === 'suppressed') {
        return '🧊 Cuồng nộ đã bị kiềm chế — Hãy dứt điểm Boss!';
      }
      if (phase === 1 && !isShielded) {
        return '💥 Khiên đã vỡ! Sát thương gây ra tối đa!';
      }
      return null;
    }

    if (phase === 1 || phase === 'transition_p2') {
      return null;
    }
    if (isShielded && !counterUnlocked) {
      return '🛡️ Phase 2 (Khiên bật): Cần Cuộn Sớ Phá Khiên rơi từ quái Ải 4!';
    }
    if (isShielded && counterUnlocked) {
      return '📜 Đang giữ Cuộn Sớ Phá Khiên! Bấm nút bên dưới để phá khiên (dùng 1 lần)!';
    }
    return '💥 Phase 3: Khiên đã vỡ tan — Tấn công dứt điểm Boss!';
  };

  const statusText = hasBoss ? getBossStatusText() : null;
  const isDangerHeader = isDemo ? phase === 3 : isEnragedPhase && enrageState === 'active';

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
              Hộ vệ bóng đêm · Còn {cultistAlive}/{cultistTotal} quái
            </AppText>
          </View>
        </View>
      )}

      {statusText ? (
        <Animated.View
          style={[
            styles.statusPill,
            isShielded
              ? counterUnlocked
                ? styles.shieldUnlockReady
                : styles.shieldActive
              : enrageState === 'active' || phase === 3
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
  shieldActive: {
    backgroundColor: '#251F14',
    borderColor: colors.gold,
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
