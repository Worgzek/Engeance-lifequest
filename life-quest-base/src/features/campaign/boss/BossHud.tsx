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

import type { CampaignStage } from '@/domain/types';
import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { BOSS_UI_ASSETS } from '@/features/campaign/boss/bossAssets';
import {
  CH2_BOSS_ANIMATIONS,
  CH2_MUMMY_ANIMATIONS,
  CH2_SCORPION_ANIMATIONS,
} from '@/features/campaign/boss/chapter2Assets';
import { getChapter2EnemyKind } from '@/features/campaign/boss/chapter2Config';
import {
  CH3_BOSS_ANIMATIONS,
  CH3_FROGFOLK_ANIMATIONS,
  CH3_TREE_ANIMATIONS,
} from '@/features/campaign/boss/chapter3Assets';
import type { BossPhase } from '@/features/campaign/boss/bossStateAdapter';
import { colors, radius, spacing } from '@/theme';

interface BossHudProps {
  chapterIndex?: number;
  stageIndex?: number;
  encounterKey?: CampaignStage['encounterKey'];
  poisonTurns?: number;
  quicksandPenalty?: number;
  slimePenalty?: number;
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
  chapterIndex = 1,
  stageIndex = 0,
  encounterKey,
  poisonTurns = 0,
  quicksandPenalty = 0,
  slimePenalty = 0,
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

  const isChapterTwo = chapterIndex === 2;
  const isChapterThree = chapterIndex === 3;
  const isEnragedPhase = phase === 2 || phase === 'transition_p2';
  const phaseText = isChapterThree
    ? hasBoss
      ? t(isEnragedPhase ? 'campaign.chapterThree.phaseTwo' : 'campaign.chapterThree.phaseOne')
      : t('campaign.boss.hud.ch2MonstersLeft', { alive: String(cultistAlive), total: String(cultistTotal) })
    : !hasBoss
    ? isChapterTwo
      ? t('campaign.boss.hud.ch2MonstersLeft', {
          alive: String(cultistAlive),
          total: String(cultistTotal),
        })
      : t('campaign.boss.hud.cultistPhase', {
          alive: String(cultistAlive),
          total: String(cultistTotal),
        })
    : phase === 'transition_p2'
      ? isChapterTwo
        ? t('campaign.boss.hud.ch2TransitionP2')
        : t('campaign.boss.hud.transitionP2')
      : isChapterTwo
        ? isEnragedPhase
          ? t('campaign.boss.hud.ch2Phase2')
          : t('campaign.boss.hud.ch2Phase1')
        : isEnragedPhase
          ? enrageState === 'suppressed'
            ? t('campaign.boss.hud.phase2Suppressed')
            : t('campaign.boss.hud.phase2Enraged')
          : isShielded
            ? t('campaign.boss.hud.phase1Shielded')
            : t('campaign.boss.hud.phase1Broken');

  const getBossStatusText = (): string | null => {
    if (isChapterThree) {
      if (poisonTurns > 0) return t('campaign.boss.hud.arenaPoison', { turns: String(poisonTurns) });
      if (slimePenalty > 0) return t('campaign.chapterThree.slimeActive', { penalty: String(slimePenalty) });
      return null;
    }
    if (isChapterTwo) {
      if (poisonTurns > 0) {
        return t('campaign.boss.hud.ch2HintPoison', { turns: String(poisonTurns) });
      }
      if (quicksandPenalty > 0) {
        return t('campaign.boss.hud.ch2HintQuicksand', { penalty: String(quicksandPenalty) });
      }
      return isEnragedPhase
        ? t('campaign.boss.hud.ch2HintPhase2')
        : t('campaign.boss.hud.ch2HintPhase1');
    }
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

  const ch2AvatarKind =
    encounterKey === 'scorpion' || encounterKey === 'elite_scorpion'
      ? 'scorpion'
      : encounterKey === 'mummy' || encounterKey === 'temple_guardian_mummy'
        ? 'mummy'
        : encounterKey === 'temple_boss'
          ? 'scorpion_boss'
          : getChapter2EnemyKind(stageIndex);
  const avatarSource = isChapterThree
    ? encounterKey === 'frog_emperor' || hasBoss
      ? isEnragedPhase
        ? CH3_BOSS_ANIMATIONS.phase2Idle[0]!.source
        : CH3_BOSS_ANIMATIONS.phase1Idle[0]!.source
      : encounterKey === 'tree_mini_boss' || stageIndex === 4 || stageIndex === 9
        ? CH3_TREE_ANIMATIONS.idle[0]!.source
        : CH3_FROGFOLK_ANIMATIONS.idle[0]!.source
    : isChapterTwo
      ? ch2AvatarKind === 'scorpion_boss'
        ? isEnragedPhase
          ? CH2_BOSS_ANIMATIONS.phase2Idle[0]!.source
          : CH2_BOSS_ANIMATIONS.phase1Idle[0]!.source
        : ch2AvatarKind === 'scorpion' || ch2AvatarKind === 'elite_scorpion'
          ? CH2_SCORPION_ANIMATIONS.idle[0]!.source
          : CH2_MUMMY_ANIMATIONS.idle[0]!.source
      : BOSS_UI_ASSETS.cultistAvatar;

  const statusText = hasBoss ? getBossStatusText() : null;
  const isDangerHeader = isChapterTwo || isChapterThree
    ? isEnragedPhase || poisonTurns > 0
    : isEnragedPhase && enrageState === 'active';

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
        isChapterTwo || isChapterThree ? (
          <View style={[styles.cultistHudRow, styles.ch2BossHudRow]}>
            <View style={[styles.cultistAvatarBox, styles.ch2BossAvatarBox]}>
              <Image
                source={avatarSource}
                resizeMode="contain"
                style={[styles.cultistAvatarImg, WEB_PIXEL_STYLE]}
              />
            </View>
            <View style={styles.cultistBarWrap}>
              <ProgressBar value={hp} max={maxHp} fill={colors.danger} />
              <AppText variant="caption" color={colors.gold}>
                {bossName} · {phaseText}
              </AppText>
            </View>
          </View>
        ) : (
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
        )
      ) : (
        <View style={styles.cultistHudRow}>
          <View style={styles.cultistAvatarBox}>
            <Image
              source={avatarSource}
              resizeMode="contain"
              style={[styles.cultistAvatarImg, WEB_PIXEL_STYLE]}
            />
          </View>
          <View style={styles.cultistBarWrap}>
            <ProgressBar value={hp} max={maxHp} fill={colors.danger} />
            <AppText variant="caption" color={colors.parchmentDim}>
              {isChapterTwo
                ? t('campaign.boss.hud.enemySub', {
                    name: bossName,
                    alive: String(cultistAlive),
                    total: String(cultistTotal),
                  })
                : t('campaign.boss.hud.cultistSub', {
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
  ch2BossHudRow: {
    borderColor: colors.gold,
  },
  ch2BossAvatarBox: {
    width: 56,
    height: 56,
    borderColor: colors.goldBright,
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
