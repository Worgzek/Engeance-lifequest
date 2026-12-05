import { useEffect, useRef } from 'react';
import { Image, Platform, StyleSheet, View, type ImageStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { CampaignStage } from '@/domain/types';
import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  BOSS_ANIMATIONS,
  BOSS_MAP_ASSETS,
  BOSS_UI_ASSETS,
  BOSS_VFX_ANIMATIONS,
  CULTIST_ANIMATIONS,
  KNIGHT_ANIMATIONS,
  type BossAnimationKey,
  type BossVfxKey,
  type CultistAnimationKey,
  type KnightAnimationKey,
} from '@/features/campaign/boss/bossAssets';
import {
  CH2_BOSS_ANIMATIONS,
  CH2_MAP_ASSETS,
  CH2_MUMMY_ANIMATIONS,
  CH2_SCORPION_ANIMATIONS,
  CH2_UI_ASSETS,
} from '@/features/campaign/boss/chapter2Assets';
import { getChapter2EnemyKind } from '@/features/campaign/boss/chapter2Config';
import {
  CH3_BOSS_ANIMATIONS,
  CH3_BOSS_VFX,
  CH3_FROGFOLK_ANIMATIONS,
  CH3_MAP_ASSETS,
  CH3_TREE_ANIMATIONS,
  CH3_UI_ASSETS,
} from '@/features/campaign/boss/chapter3Assets';
import type { BossPhase, DroppedLootView } from '@/features/campaign/boss/bossStateAdapter';
import { PixelSprite } from '@/features/campaign/boss/PixelSprite';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { colors, radius, spacing } from '@/theme';

interface BossArenaProps {
  chapterIndex?: number;
  stageIndex?: number;
  encounterKey?: CampaignStage['encounterKey'];
  mapKey?: CampaignStage['mapKey'];
  poisonTurns?: number;
  quicksandPenalty?: number;
  slimePenalty?: number;
  hasBoss: boolean;
  cultistTotal: number;
  cultistAlive: number;
  cultistAnim: CultistAnimationKey;
  heroAnim: KnightAnimationKey;
  phase: BossPhase;
  isDarkMap?: boolean;
  isShielded: boolean;
  bossAnim: BossAnimationKey;
  activeVfx: BossVfxKey | null;
  dialogue: string | null;
  floatingText: string | null;
  floatingTone: 'blocked' | 'break' | 'crit' | 'enemy';
  shakeKey: number;
  flashKey: number;
  playerLungeKey: number;
  playerAdvancing?: boolean;
  playerStrikeHoldMs?: number;
  enemyAdvancing: boolean;
  activeCultistIndex?: number | null;
  dyingCultistIndices?: readonly number[];
  bossDefeated?: boolean;
  droppedLoot?: DroppedLootView | null;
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

interface CultistUnitProps {
  idx: number;
  chapterIndex: number;
  stageIndex: number;
  encounterKey?: CampaignStage['encounterKey'];
  isAttacker: boolean;
  isDying: boolean;
  cultistAnim: CultistAnimationKey;
  cultistScale: number;
  cultistSlotWidth: number;
  isHeroActing: boolean;
  isEnemyActing: boolean;
  enemyAdvanceX: SharedValue<number>;
}

function CultistUnit({
  idx,
  chapterIndex,
  stageIndex,
  encounterKey,
  isAttacker,
  isDying,
  cultistAnim,
  cultistScale,
  cultistSlotWidth,
  isHeroActing,
  isEnemyActing,
  enemyAdvanceX,
}: CultistUnitProps) {
  const fadeOpacity = useSharedValue(1);

  useEffect(() => {
    if (isDying) {
      fadeOpacity.value = withDelay(
        520,
        withTiming(0, { duration: 480, reduceMotion: ReduceMotion.Never }),
        ReduceMotion.Never,
      );
    } else {
      fadeOpacity.value = 1;
    }
  }, [isDying, fadeOpacity]);

  const slotAnimatedStyle = useAnimatedStyle(() => ({
    opacity: fadeOpacity.value,
    transform: [{ translateX: isAttacker ? enemyAdvanceX.value : 0 }],
  }));

  const animKey: CultistAnimationKey = isDying
    ? 'death'
    : cultistAnim === 'death'
      ? 'death'
      : isAttacker
        ? cultistAnim
        : 'idle';
  const ch2AnimKey = animKey === 'slash' ? 'attack' : animKey;
  const ch2Kind =
    chapterIndex === 2
      ? encounterKey === 'scorpion' || encounterKey === 'elite_scorpion'
        ? 'scorpion'
        : encounterKey === 'mummy' || encounterKey === 'temple_guardian_mummy'
          ? 'mummy'
          : getChapter2EnemyKind(stageIndex)
      : null;
  const ch3Kind =
    chapterIndex === 3
      ? encounterKey === 'tree_mini_boss' || stageIndex === 4 || stageIndex === 9
        ? 'tree'
        : 'frogfolk'
      : null;
  const frames =
    ch3Kind === 'tree'
      ? CH3_TREE_ANIMATIONS[ch2AnimKey]
      : ch3Kind === 'frogfolk'
        ? CH3_FROGFOLK_ANIMATIONS[ch2AnimKey]
        : ch2Kind === 'mummy'
          ? CH2_MUMMY_ANIMATIONS[ch2AnimKey]
          : ch2Kind === 'scorpion' || ch2Kind === 'elite_scorpion'
            ? CH2_SCORPION_ANIMATIONS[ch2AnimKey]
            : CULTIST_ANIMATIONS[animKey];
  const staggerBottom = idx % 2 === 1 ? 14 : 0;
  const freezeIdle = animKey === 'idle' && (isHeroActing || (isEnemyActing && !isAttacker));

  return (
    <Animated.View
      style={[
        styles.cultistSlot,
        {
          width: cultistSlotWidth,
          marginBottom: staggerBottom,
          zIndex: isAttacker ? 30 : 10 - idx,
        },
        slotAnimatedStyle,
      ]}
    >
      <PixelSprite
        frames={frames}
        scale={cultistScale}
        fps={
          animKey === 'death'
            ? 8
            : animKey === 'walk'
              ? 12
              : animKey === 'slash'
                ? 11
                : 5
        }
        loop={animKey === 'idle' || animKey === 'walk'}
        paused={freezeIdle}
        flipX
      />
    </Animated.View>
  );
}

export function BossArena({
  chapterIndex = 1,
  stageIndex = 0,
  encounterKey,
  mapKey,
  poisonTurns = 0,
  quicksandPenalty = 0,
  slimePenalty = 0,
  hasBoss,
  cultistTotal,
  cultistAlive,
  cultistAnim,
  heroAnim,
  phase,
  isDarkMap,
  isShielded,
  bossAnim,
  activeVfx,
  dialogue,
  floatingText,
  floatingTone,
  shakeKey,
  flashKey,
  playerLungeKey,
  playerAdvancing,
  playerStrikeHoldMs = 420,
  enemyAdvancing,
  activeCultistIndex = null,
  dyingCultistIndices = [],
  bossDefeated = false,
  droppedLoot = null,
  playerName,
  playerHp,
  playerMaxHp,
  playerMp,
  playerMaxMp,
  onBossAnimEnd,
  onVfxEnd,
}: BossArenaProps) {
  const { t } = useTranslation();
  const { isMobile } = useLayoutMode();
  const heroBoxRef = useRef({ x: 24, width: 160 });
  const enemyBoxRef = useRef({ x: 340, width: 180 });
  const strikeHoldMsRef = useRef(playerStrikeHoldMs);
  strikeHoldMsRef.current = playerStrikeHoldMs;

  const shakeX = useSharedValue(0);
  const shakeY = useSharedValue(0);
  const flashOpacity = useSharedValue(0);
  const phase2MapOpacity = useSharedValue(phase === 2 || phase === 'transition_p2' ? 1 : 0);
  const playerLungeX = useSharedValue(0);
  const enemyAdvanceX = useSharedValue(0);
  const floatY = useSharedValue(0);
  const floatOpacity = useSharedValue(0);
  const bossFadeOpacity = useSharedValue(1);

  useEffect(() => {
    if (bossDefeated) {
      bossFadeOpacity.value = withTiming(0, {
        duration: 720,
        reduceMotion: ReduceMotion.Never,
      });
    } else {
      bossFadeOpacity.value = 1;
    }
  }, [bossDefeated, bossFadeOpacity]);

  useEffect(() => {
    const darkMap =
      hasBoss && (isDarkMap !== undefined ? isDarkMap : phase === 2 || phase === 'transition_p2');
    phase2MapOpacity.value = withTiming(darkMap ? 1 : 0, {
      duration: 500,
      reduceMotion: ReduceMotion.Never,
    });
  }, [hasBoss, isDarkMap, phase, phase2MapOpacity]);

  useEffect(() => {
    if (shakeKey === 0) {
      return;
    }
    shakeX.value = withSequence(
      withTiming(-11, { duration: 40, reduceMotion: ReduceMotion.Never }),
      withTiming(11, { duration: 40, reduceMotion: ReduceMotion.Never }),
      withTiming(-9, { duration: 40, reduceMotion: ReduceMotion.Never }),
      withTiming(8, { duration: 40, reduceMotion: ReduceMotion.Never }),
      withTiming(-5, { duration: 40, reduceMotion: ReduceMotion.Never }),
      withTiming(4, { duration: 40, reduceMotion: ReduceMotion.Never }),
      withTiming(0, { duration: 45, reduceMotion: ReduceMotion.Never }),
    );
    shakeY.value = withSequence(
      withTiming(6, { duration: 40, reduceMotion: ReduceMotion.Never }),
      withTiming(-6, { duration: 40, reduceMotion: ReduceMotion.Never }),
      withTiming(4, { duration: 40, reduceMotion: ReduceMotion.Never }),
      withTiming(-3, { duration: 40, reduceMotion: ReduceMotion.Never }),
      withTiming(0, { duration: 50, reduceMotion: ReduceMotion.Never }),
    );
  }, [shakeKey, shakeX, shakeY]);

  useEffect(() => {
    if (flashKey === 0) {
      return;
    }
    flashOpacity.value = withSequence(
      withTiming(0.8, { duration: 70, reduceMotion: ReduceMotion.Never }),
      withTiming(0, { duration: 260, reduceMotion: ReduceMotion.Never }),
    );
  }, [flashKey, flashOpacity]);

  useEffect(() => {
    if (playerAdvancing !== undefined) {
      if (playerAdvancing) {
        const heroBox = heroBoxRef.current;
        const enemyBox = enemyBoxRef.current;
        const gap = enemyBox.x - (heroBox.x + heroBox.width);
        const dashDistance = Math.max(40, Math.round(gap + (isMobile ? 24 : 38)));
        playerLungeX.value = withTiming(dashDistance, {
          duration: 260,
          reduceMotion: ReduceMotion.Never,
        });
      } else {
        playerLungeX.value = withTiming(0, {
          duration: 240,
          reduceMotion: ReduceMotion.Never,
        });
      }
      return;
    }
    if (playerLungeKey === 0) {
      return;
    }
    const heroBox = heroBoxRef.current;
    const enemyBox = enemyBoxRef.current;
    const gap = enemyBox.x - (heroBox.x + heroBox.width);
    const dashDistance = Math.max(40, Math.round(gap + (isMobile ? 24 : 38)));
    const holdMs = Math.max(360, strikeHoldMsRef.current);
    playerLungeX.value = withSequence(
      withTiming(dashDistance, { duration: 260, reduceMotion: ReduceMotion.Never }),
      withTiming(dashDistance, { duration: holdMs, reduceMotion: ReduceMotion.Never }),
      withTiming(0, { duration: 240, reduceMotion: ReduceMotion.Never }),
    );
  }, [playerAdvancing, playerLungeKey, playerLungeX, isMobile]);

  const baseCultistScale = getCultistScale(cultistTotal);
  const cultistScale =
    chapterIndex === 2
      ? Number((baseCultistScale * 1.25).toFixed(2))
      : chapterIndex === 3
        ? encounterKey === 'tree_mini_boss' || stageIndex === 4 || stageIndex === 9
          ? Number((baseCultistScale * 1.25).toFixed(2))
          : Number((baseCultistScale * 1.35).toFixed(2))
        : baseCultistScale;
  const cultistList = Array.from({ length: cultistAlive }, (_, idx) => idx);
  const cultistSlotWidth =
    (chapterIndex === 2 || chapterIndex === 3) && cultistTotal >= 4
      ? Math.round(82 * baseCultistScale)
      : Math.round(92 * baseCultistScale);
  const heroSpriteScale = isMobile ? 1.35 : 1.55;
  const bossSpriteScale =
    chapterIndex === 2 && phase === 1
      ? isMobile
        ? 1.85
        : 2.15
      : chapterIndex === 3
        ? isMobile
          ? 1.5
          : 1.8
        : isMobile
          ? 1.55
          : 1.8;

  useEffect(() => {
    if (enemyAdvancing) {
      const heroBox = heroBoxRef.current;
      const enemyBox = enemyBoxRef.current;
      const gap = enemyBox.x - (heroBox.x + heroBox.width);
      const extraIndexOffset =
        !hasBoss && activeCultistIndex !== null && activeCultistIndex > 0
          ? activeCultistIndex * (cultistSlotWidth + 6)
          : 0;
      const dashDistance = Math.max(
        40,
        Math.round(gap + (isMobile ? 24 : 38) + extraIndexOffset),
      );
      enemyAdvanceX.value = withTiming(-dashDistance, {
        duration: 260,
        reduceMotion: ReduceMotion.Never,
      });
    } else {
      enemyAdvanceX.value = withTiming(0, {
        duration: 260,
        reduceMotion: ReduceMotion.Never,
      });
    }
  }, [
    enemyAdvancing,
    enemyAdvanceX,
    hasBoss,
    activeCultistIndex,
    cultistSlotWidth,
    isMobile,
  ]);

  useEffect(() => {
    if (!floatingText) {
      floatOpacity.value = 0;
      return;
    }
    floatY.value = 10;
    floatOpacity.value = 1;
    floatY.value = withTiming(-26, { duration: 850, reduceMotion: ReduceMotion.Never });
    floatOpacity.value = withSequence(
      withTiming(1, { duration: 550, reduceMotion: ReduceMotion.Never }),
      withTiming(0, { duration: 350, reduceMotion: ReduceMotion.Never }),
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

  const bossFadeStyle = useAnimatedStyle(() => ({
    opacity: bossFadeOpacity.value,
  }));

  const isLoopingHeroAnim = heroAnim === 'idle' || heroAnim === 'walk';
  const heroFrames = KNIGHT_ANIMATIONS[heroAnim];

  const isLoopingBossAnim =
    bossAnim === 'phase1Idle' ||
    bossAnim === 'phase2Idle' ||
    bossAnim === 'phase1Walk' ||
    bossAnim === 'phase2Walk';
  const getCh2BossFrames = (anim: BossAnimationKey) => {
    switch (anim) {
      case 'phase1Idle':
        return CH2_BOSS_ANIMATIONS.phase1Idle;
      case 'phase1Walk':
        return CH2_BOSS_ANIMATIONS.phase1Walk;
      case 'phase1HeavyCleave':
        return CH2_BOSS_ANIMATIONS.phase1ClawSlash;
      case 'phase1ShieldSlam':
        return CH2_BOSS_ANIMATIONS.phase1TailThrust;
      case 'transition':
        return CH2_BOSS_ANIMATIONS.transition;
      case 'phase2Idle':
        return CH2_BOSS_ANIMATIONS.phase2Idle;
      case 'phase2Walk':
        return CH2_BOSS_ANIMATIONS.phase2SandDive;
      case 'phase2FlameTripleSlash':
        return CH2_BOSS_ANIMATIONS.phase2QuicksandBreath;
      case 'phase2MeteorLeap':
        return CH2_BOSS_ANIMATIONS.phase2Sandstorm;
    }
  };
  const getCh3BossFrames = (anim: BossAnimationKey) => {
    switch (anim) {
      case 'phase1Idle':
        return CH3_BOSS_ANIMATIONS.phase1Idle;
      case 'phase1Walk':
        return CH3_BOSS_ANIMATIONS.phase1Walk;
      case 'phase1HeavyCleave':
        return CH3_BOSS_ANIMATIONS.phase1TongueLash;
      case 'phase1ShieldSlam':
        return CH3_BOSS_ANIMATIONS.phase1SpitSlime;
      case 'transition':
        return CH3_BOSS_ANIMATIONS.transition;
      case 'phase2Idle':
      case 'phase2Walk':
        return CH3_BOSS_ANIMATIONS.phase2Idle;
      case 'phase2FlameTripleSlash':
        return CH3_BOSS_ANIMATIONS.phase2VineWhip;
      case 'phase2MeteorLeap':
        return CH3_BOSS_ANIMATIONS.phase2Spores;
    }
  };
  const bossFrames =
    chapterIndex === 3
      ? getCh3BossFrames(bossAnim)
      : chapterIndex === 2
        ? getCh2BossFrames(bossAnim)
        : BOSS_ANIMATIONS[bossAnim];
  const ch2MapSource =
    mapKey === 'ancient_temple' || stageIndex >= 9 ? CH2_MAP_ASSETS.temple : CH2_MAP_ASSETS.desert;
  const ch3MapSource =
    mapKey === 'swamp_boss_arena' || stageIndex >= 14 ? CH3_MAP_ASSETS.bossArena : CH3_MAP_ASSETS.swamp;
  const mapPhase1Source =
    chapterIndex === 3 ? ch3MapSource : chapterIndex === 2 ? ch2MapSource : BOSS_MAP_ASSETS.phase1;
  const mapPhase2Source =
    chapterIndex === 3
      ? CH3_MAP_ASSETS.bossArena
      : chapterIndex === 2
        ? CH2_MAP_ASSETS.temple
        : BOSS_MAP_ASSETS.phase2;
  const vfxFrames = activeVfx ? BOSS_VFX_ANIMATIONS[activeVfx] : null;
  const isVfxLooping =
    activeVfx === 'fireTrail' ||
    activeVfx === 'meteorImpact' ||
    activeVfx === 'death_explosion' ||
    activeVfx === 'toad_death';

  const isHeroActing = heroAnim === 'normalSlash' || heroAnim === 'heavySlash';
  const isEnemyActing =
    enemyAdvancing ||
    activeCultistIndex !== null ||
    cultistAnim === 'walk' ||
    cultistAnim === 'slash' ||
    bossAnim === 'phase1Walk' ||
    bossAnim === 'phase2Walk' ||
    bossAnim === 'phase1HeavyCleave' ||
    bossAnim === 'phase1ShieldSlam' ||
    bossAnim === 'phase2FlameTripleSlash' ||
    bossAnim === 'phase2MeteorLeap';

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
      style={[
        styles.arenaOuter,
        isMobile ? styles.arenaMobile : styles.arenaDesktop,
        arenaShakeStyle,
      ]}
    >
      <Image source={mapPhase1Source} resizeMode="cover" style={[styles.mapLayer, WEB_PIXEL_STYLE]} />
      <Animated.Image
        source={mapPhase2Source}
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
          {poisonTurns > 0 ? (
            <AppText variant="caption" color="#7ef29d">
              {t('campaign.boss.hud.arenaPoison', { turns: String(poisonTurns) })}
            </AppText>
          ) : null}
          {quicksandPenalty > 0 ? (
            <AppText variant="caption" color="#f5c469">
              {t('campaign.boss.hud.arenaQuicksand', { penalty: String(quicksandPenalty) })}
            </AppText>
          ) : null}
          {slimePenalty > 0 ? (
            <AppText variant="caption" color="#8be866">
              {t('campaign.chapterThree.slimeActive', { penalty: String(slimePenalty) })}
            </AppText>
          ) : null}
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
        <Animated.View
          onLayout={(e) => {
            const { x, width } = e.nativeEvent.layout;
            heroBoxRef.current = { x, width };
          }}
          style={[styles.heroSlot, playerStyle]}
        >
          <View style={styles.heroShadow} pointerEvents="none" />
          {slimePenalty > 0 ? (
            <Image
              source={CH3_BOSS_VFX.slimePuddle[0]!.source}
              resizeMode="contain"
              style={[styles.slimePuddleUnderHero, WEB_PIXEL_STYLE]}
            />
          ) : null}
          <PixelSprite
            frames={heroFrames}
            scale={heroSpriteScale}
            fps={
              heroAnim === 'heavySlash' || heroAnim === 'normalSlash'
                ? 13
                : heroAnim === 'walk'
                  ? 14
                  : 6
            }
            loop={isLoopingHeroAnim}
            paused={isEnemyActing && heroAnim === 'idle'}
          />
        </Animated.View>

        <Animated.View
          onLayout={(e) => {
            const { x, width } = e.nativeEvent.layout;
            enemyBoxRef.current = { x, width };
          }}
          style={[
            styles.enemyCluster,
            isEnemyActing ? styles.enemyClusterFront : null,
            hasBoss ? enemyStyle : null,
          ]}
        >
          {cultistAlive > 0 ? (
            <View style={styles.cultistFormation}>
              {cultistList.map((idx) => (
                <CultistUnit
                  key={idx}
                  idx={idx}
                  chapterIndex={chapterIndex}
                  stageIndex={stageIndex}
                  encounterKey={encounterKey}
                  isAttacker={activeCultistIndex !== null && idx === activeCultistIndex}
                  isDying={dyingCultistIndices.includes(idx)}
                  cultistAnim={cultistAnim}
                  cultistScale={cultistScale}
                  cultistSlotWidth={cultistSlotWidth}
                  isHeroActing={isHeroActing}
                  isEnemyActing={isEnemyActing}
                  enemyAdvanceX={enemyAdvanceX}
                />
              ))}
            </View>
          ) : null}

          {hasBoss ? (
            <Animated.View style={[styles.bossStage, bossFadeStyle]}>
              {isShielded ? <View style={styles.shieldAura} pointerEvents="none" /> : null}
              <View style={styles.bossShadow} pointerEvents="none" />
              <PixelSprite
                frames={bossFrames}
                scale={bossSpriteScale}
                fps={
                  bossAnim === 'transition'
                    ? 6
                    : bossAnim === 'phase1Walk' || bossAnim === 'phase2Walk'
                      ? 11
                      : bossAnim === 'phase1Idle' || bossAnim === 'phase2Idle'
                        ? 5
                        : 10
                }
                loop={isLoopingBossAnim}
                paused={isHeroActing && (bossAnim === 'phase1Idle' || bossAnim === 'phase2Idle')}
                flipX
                onAnimationEnd={onBossAnimEnd}
              />
            </Animated.View>
          ) : null}

          {droppedLoot ? (
            <View style={styles.lootDropWrap}>
              <Image
                source={
                  droppedLoot.icon === 'pouch'
                    ? chapterIndex === 3
                      ? CH3_UI_ASSETS.swampCharm
                      : chapterIndex === 2
                        ? CH2_UI_ASSETS.leatherPouch
                        : BOSS_UI_ASSETS.lootPouch
                    : BOSS_UI_ASSETS.counterScroll
                }
                resizeMode="contain"
                style={[styles.lootDropImg, WEB_PIXEL_STYLE]}
              />
              <View style={styles.lootDropTag}>
                <AppText variant="caption" color={colors.goldBright}>
                  {droppedLoot.label}
                </AppText>
              </View>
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
    zIndex: 6,
  },
  heroShadow: {
    position: 'absolute',
    bottom: 2,
    width: 108,
    height: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  slimePuddleUnderHero: {
    position: 'absolute',
    bottom: -4,
    width: 120,
    height: 44,
    opacity: 0.92,
  },
  enemyCluster: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    minHeight: 205,
    zIndex: 4,
  },
  enemyClusterFront: {
    zIndex: 7,
  },
  cultistFormation: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    gap: 6,
  },
  cultistSlot: {
    height: 155,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'visible',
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
  lootDropWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginRight: spacing.lg,
    gap: 4,
  },
  lootDropImg: {
    width: 64,
    height: 56,
  },
  lootDropTag: {
    backgroundColor: 'rgba(20, 16, 11, 0.92)',
    borderWidth: 1,
    borderColor: '#F2C14E',
    borderRadius: radius.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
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
