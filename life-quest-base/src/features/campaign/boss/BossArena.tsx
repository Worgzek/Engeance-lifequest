import { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, View, type ImageStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  BOSS_ANIMATIONS,
  BOSS_MAP_ASSETS,
  BOSS_VFX_ANIMATIONS,
  CULTIST_ANIMATIONS,
  KNIGHT_ANIMATIONS,
  type BossAnimationKey,
  type BossVfxKey,
  type CultistAnimationKey,
  type KnightAnimationKey,
} from '@/features/campaign/boss/bossAssets';
import type { BossPhase } from '@/features/campaign/boss/bossStateAdapter';
import { PixelSprite } from '@/features/campaign/boss/PixelSprite';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { colors, radius, spacing } from '@/theme';

interface BossArenaProps {
  hasBoss: boolean;
  cultistTotal: number;
  cultistAlive: number;
  cultistAnim: CultistAnimationKey;
  heroAnim: KnightAnimationKey;
  phase: BossPhase;
  isShielded: boolean;
  bossAnim: BossAnimationKey;
  activeVfx: BossVfxKey | null;
  dialogue: string | null;
  floatingText: string | null;
  floatingTone: 'blocked' | 'break' | 'crit' | 'enemy';
  shakeKey: number;
  flashKey: number;
  playerLungeKey: number;
  enemyAdvancing: boolean;
  playerName: string;
  playerHp: number;
  playerMaxHp: number;
  playerMp: number;
  playerMaxMp: number;
  onBossAnimEnd?: () => void;
  onVfxEnd?: () => void;
}

const WEB_PIXEL_STYLE =
  Platform.OS === 'web'
    ? ({ imageRendering: 'pixelated' } as unknown as ImageStyle)
    : undefined;

function getCultistScale(total: number): number {
  if (total <= 1) {
    return 0.92;
  }
  if (total <= 2) {
    return 0.82;
  }
  if (total <= 3) {
    return 0.74;
  }
  return 0.68;
}

export function BossArena({
  hasBoss,
  cultistTotal,
  cultistAlive,
  cultistAnim,
  heroAnim,
  phase,
  isShielded,
  bossAnim,
  activeVfx,
  dialogue,
  floatingText,
  floatingTone,
  shakeKey,
  flashKey,
  playerLungeKey,
  enemyAdvancing,
  playerName,
  playerHp,
  playerMaxHp,
  playerMp,
  playerMaxMp,
  onBossAnimEnd,
  onVfxEnd,
}: BossArenaProps) {
  const { isMobile } = useLayoutMode();
  const reducedMotion = useReducedMotion();
  const [arenaWidth, setArenaWidth] = useState(520);

  const shakeX = useSharedValue(0);
  const shakeY = useSharedValue(0);
  const flashOpacity = useSharedValue(0);
  const phase2MapOpacity = useSharedValue(phase === 3 || phase === 'transition_p3' ? 1 : 0);
  const playerLungeX = useSharedValue(0);
  const enemyAdvanceX = useSharedValue(0);
  const floatY = useSharedValue(0);
  const floatOpacity = useSharedValue(0);

  useEffect(() => {
    const darkMap = hasBoss && (phase === 3 || phase === 'transition_p3');
    phase2MapOpacity.value = withTiming(darkMap ? 1 : 0, { duration: 500 });
  }, [hasBoss, phase, phase2MapOpacity]);

  useEffect(() => {
    if (shakeKey === 0 || reducedMotion) {
      return;
    }
    shakeX.value = withSequence(
      withTiming(-11, { duration: 40 }),
      withTiming(11, { duration: 40 }),
      withTiming(-9, { duration: 40 }),
      withTiming(8, { duration: 40 }),
      withTiming(-5, { duration: 40 }),
      withTiming(4, { duration: 40 }),
      withTiming(0, { duration: 45 }),
    );
    shakeY.value = withSequence(
      withTiming(6, { duration: 40 }),
      withTiming(-6, { duration: 40 }),
      withTiming(4, { duration: 40 }),
      withTiming(-3, { duration: 40 }),
      withTiming(0, { duration: 50 }),
    );
  }, [shakeKey, shakeX, shakeY, reducedMotion]);

  useEffect(() => {
    if (flashKey === 0 || reducedMotion) {
      return;
    }
    flashOpacity.value = withSequence(
      withTiming(0.8, { duration: 70 }),
      withTiming(0, { duration: 260 }),
    );
  }, [flashKey, flashOpacity, reducedMotion]);

  useEffect(() => {
    if (playerLungeKey === 0 || reducedMotion) {
      return;
    }
    const dashDistance = Math.min(220, Math.max(70, Math.round(arenaWidth * 0.28)));
    playerLungeX.value = withSequence(
      withTiming(dashDistance, { duration: 140 }),
      withTiming(0, { duration: 240 }),
    );
  }, [playerLungeKey, playerLungeX, arenaWidth, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      enemyAdvanceX.value = 0;
      return;
    }
    if (enemyAdvancing) {
      const dashDistance = Math.min(220, Math.max(80, Math.round(arenaWidth * 0.3)));
      enemyAdvanceX.value = withTiming(-dashDistance, { duration: 300 });
    } else {
      enemyAdvanceX.value = withTiming(0, { duration: 280 });
    }
  }, [enemyAdvancing, enemyAdvanceX, arenaWidth, reducedMotion]);

  useEffect(() => {
    if (!floatingText) {
      floatOpacity.value = 0;
      return;
    }
    floatY.value = 10;
    floatOpacity.value = 1;
    floatY.value = withTiming(-26, { duration: 850 });
    floatOpacity.value = withSequence(
      withTiming(1, { duration: 550 }),
      withTiming(0, { duration: 350 }),
    );
  }, [floatingText, shakeKey, playerLungeKey, floatY, floatOpacity]);

  const arenaShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }, { translateY: shakeY.value }],
  }));

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
  }));

  const phase2Style = useAnimatedStyle(() => ({
    opacity: phase2MapOpacity.value,
  }));

  const playerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: playerLungeX.value }],
  }));

  const enemyStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: enemyAdvanceX.value }],
  }));

  const floatStyle = useAnimatedStyle(() => ({
    opacity: floatOpacity.value,
    transform: [{ translateY: floatY.value }],
  }));

  const isLoopingHeroAnim = heroAnim === 'idle' || heroAnim === 'walk';
  const heroFrames = KNIGHT_ANIMATIONS[heroAnim];

  const isLoopingBossAnim =
    bossAnim === 'phase1Idle' ||
    bossAnim === 'phase2Idle' ||
    bossAnim === 'phase1Walk' ||
    bossAnim === 'phase2Walk';
  const bossFrames = BOSS_ANIMATIONS[bossAnim];
  const vfxFrames = activeVfx ? BOSS_VFX_ANIMATIONS[activeVfx] : null;
  const isVfxLooping = activeVfx === 'fireTrail' || activeVfx === 'meteorImpact';

  const cultistScale = getCultistScale(cultistTotal);
  const cultistList = Array.from({ length: cultistAlive }, (_, idx) => idx);
  const heroSpriteScale = isMobile ? 1.35 : 1.55;
  const bossSpriteScale = isMobile ? 1.55 : 1.8;

  const floatingColor =
    floatingTone === 'break'
      ? '#FFE066'
      : floatingTone === 'crit'
        ? '#FF9F43'
        : floatingTone === 'enemy'
          ? '#FF6B6B'
          : colors.parchmentDim;

  return (
    <Animated.View
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0) {
          setArenaWidth(w);
        }
      }}
      style={[
        styles.arenaOuter,
        isMobile ? styles.arenaMobile : styles.arenaDesktop,
        arenaShakeStyle,
      ]}
    >
      <Image source={BOSS_MAP_ASSETS.phase1} resizeMode="cover" style={[styles.mapLayer, WEB_PIXEL_STYLE]} />
      <Animated.Image
        source={BOSS_MAP_ASSETS.phase2}
        resizeMode="cover"
        style={[styles.mapLayer, WEB_PIXEL_STYLE, phase2Style]}
      />
      <View style={styles.vignette} pointerEvents="none" />

      <View style={styles.topRow}>
        <View style={styles.playerHudCard}>
          <AppText variant="label" color={colors.ivory} numberOfLines={1}>
            {playerName}
          </AppText>
          <ProgressBar value={playerHp} max={playerMaxHp} fill={colors.sage} />
          <AppText variant="caption" color={colors.parchment}>
            HP {playerHp}/{playerMaxHp} · MP {playerMp}/{playerMaxMp}
          </AppText>
        </View>

        {dialogue ? (
          <View style={styles.dialogueBox}>
            <AppText variant="caption" color={colors.goldBright} style={styles.dialogueText}>
              “{dialogue}”
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.stageFloor}>
        <Animated.View style={[styles.heroSlot, playerStyle]}>
          <View style={styles.heroShadow} pointerEvents="none" />
          <PixelSprite
            frames={heroFrames}
            scale={heroSpriteScale}
            fps={
              heroAnim === 'heavySlash' || heroAnim === 'normalSlash'
                ? 11
                : heroAnim === 'walk'
                  ? 9
                  : 6
            }
            loop={isLoopingHeroAnim}
          />
        </Animated.View>

        <Animated.View style={[styles.enemyCluster, enemyStyle]}>
          {cultistAlive > 0 ? (
            <View style={styles.cultistCenter}>
              {cultistList.map((idx) => {
                const animKey: CultistAnimationKey =
                  idx === 0 ? cultistAnim : cultistAnim === 'death' ? 'death' : cultistAnim === 'walk' ? 'walk' : 'idle';
                const frames = CULTIST_ANIMATIONS[animKey];
                return (
                  <View key={idx} style={styles.cultistSlot}>
                    <PixelSprite
                      frames={frames}
                      scale={cultistScale}
                      fps={animKey === 'idle' ? 5 : 8}
                      loop={animKey === 'idle' || animKey === 'walk'}
                      flipX
                    />
                  </View>
                );
              })}
            </View>
          ) : null}

          {hasBoss ? (
            <View style={styles.bossStage}>
              {isShielded ? <View style={styles.shieldAura} pointerEvents="none" /> : null}
              <View style={styles.bossShadow} pointerEvents="none" />
              <PixelSprite
                frames={bossFrames}
                scale={bossSpriteScale}
                fps={bossAnim === 'transition' ? 5 : 7}
                loop={isLoopingBossAnim}
                flipX
                onAnimationEnd={onBossAnimEnd}
              />
            </View>
          ) : null}

          {vfxFrames ? (
            <View style={styles.vfxOverlay} pointerEvents="none">
              <PixelSprite
                frames={vfxFrames}
                scale={1.75}
                fps={10}
                loop={isVfxLooping}
                onAnimationEnd={onVfxEnd}
              />
            </View>
          ) : null}

          {floatingText ? (
            <Animated.View style={[styles.floatingCallout, floatStyle]} pointerEvents="none">
              <AppText
                variant={floatingTone === 'break' ? 'heading' : 'label'}
                color={floatingColor}
                style={styles.floatingCalloutText}
              >
                {floatingText}
              </AppText>
            </Animated.View>
          ) : null}
        </Animated.View>
      </View>

      <Animated.View pointerEvents="none" style={[styles.flashOverlay, flashStyle]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  arenaOuter: {
    position: 'relative',
    width: '100%',
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.lineStrong,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  arenaMobile: {
    minHeight: 330,
  },
  arenaDesktop: {
    minHeight: 420,
  },
  mapLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  vignette: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(11, 10, 8, 0.28)',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
    zIndex: 6,
  },
  playerHudCard: {
    width: 195,
    backgroundColor: 'rgba(18, 17, 14, 0.88)',
    borderWidth: 1,
    borderColor: colors.goldDeep,
    borderRadius: radius.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: 3,
  },
  dialogueBox: {
    flexShrink: 1,
    maxWidth: '58%',
    backgroundColor: 'rgba(16, 14, 12, 0.92)',
    borderWidth: 2,
    borderColor: colors.gold,
    borderRadius: radius.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  dialogueText: {
    fontStyle: 'italic',
  },
  stageFloor: {
    position: 'relative',
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    minHeight: 230,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  heroSlot: {
    position: 'relative',
    minWidth: 160,
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 4,
  },
  heroShadow: {
    position: 'absolute',
    bottom: 2,
    width: 108,
    height: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  enemyCluster: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    minHeight: 205,
    zIndex: 3,
  },
  cultistCenter: {
    maxWidth: 290,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    gap: 4,
  },
  cultistSlot: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bossStage: {
    position: 'relative',
    minWidth: 180,
    minHeight: 215,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: spacing.xs,
  },
  bossShadow: {
    position: 'absolute',
    bottom: 2,
    width: 132,
    height: 20,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  shieldAura: {
    position: 'absolute',
    bottom: 10,
    width: 172,
    height: 172,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(196, 164, 106, 0.8)',
    backgroundColor: 'rgba(196, 164, 106, 0.16)',
  },
  vfxOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingCallout: {
    position: 'absolute',
    top: -10,
    right: 12,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    backgroundColor: 'rgba(14, 11, 9, 0.88)',
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    zIndex: 8,
  },
  floatingCalloutText: {
    textAlign: 'center',
  },
  flashOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FFF5D6',
    zIndex: 10,
  },
});
