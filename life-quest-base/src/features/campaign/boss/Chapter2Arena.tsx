import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { KNIGHT_ANIMATIONS, type KnightAnimationKey, type SpriteFrame } from '@/features/campaign/boss/bossAssets';
import { PixelSprite } from '@/features/campaign/boss/PixelSprite';
import {
  CH2_BOSS_ANIMATIONS,
  CH2_BOSS_VFX,
  CH2_MAP_ASSETS,
  CH2_MUMMY_ANIMATIONS,
  CH2_SCORPION_ANIMATIONS,
  CH2_UI_ASSETS,
} from '@/features/campaign/boss/chapter2Assets';
import {
  CHAPTER_2_BOSS_STAGE_INDEX,
  CHAPTER_2_BOSS_STATS,
  CHAPTER_2_LEATHER_POUCH_STAGE_INDEX,
  CHAPTER_2_STAGE_COUNT,
  getChapter2EnemyCount,
  getChapter2EnemyKind,
  getChapter2EnemyName,
  getChapter2MapVariant,
} from '@/features/campaign/boss/chapter2Config';
import { colors, radius, spacing } from '@/theme';

interface Chapter2ArenaProps {
  initialStageIndex?: number;
  onExit?: () => void;
}

type Ch2VfxKind = 'venom' | 'quicksand' | 'sand_slash' | 'death_explosion' | null;

export function Chapter2Arena({ initialStageIndex = 0, onExit }: Chapter2ArenaProps) {
  const [stageIndex, setStageIndex] = useState(
    Math.max(0, Math.min(CHAPTER_2_STAGE_COUNT - 1, initialStageIndex)),
  );
  const [unlockedStageIndex, setUnlockedStageIndex] = useState(
    Math.max(0, Math.min(CHAPTER_2_STAGE_COUNT - 1, initialStageIndex)),
  );
  const enemyKind = getChapter2EnemyKind(stageIndex);
  const enemyCount = getChapter2EnemyCount(stageIndex);
  const isBoss = enemyKind === 'scorpion_boss';
  const isElite = enemyKind === 'elite_scorpion';
  const mapSource = getChapter2MapVariant(stageIndex) === 'temple' ? CH2_MAP_ASSETS.temple : CH2_MAP_ASSETS.desert;

  const baseEnemyHp = isBoss ? CHAPTER_2_BOSS_STATS.maxHp : isElite ? 95 : enemyKind === 'scorpion' ? 70 : 55;
  const baseEnemyAtk = isBoss ? CHAPTER_2_BOSS_STATS.attack : isElite ? 14 : enemyKind === 'scorpion' ? 11 : 9;
  const baseEnemyDef = isBoss ? CHAPTER_2_BOSS_STATS.defense : isElite ? 6 : 4;

  const [playerHp, setPlayerHp] = useState(140);
  const playerMaxHp = 140;
  const [playerMp, setPlayerMp] = useState(40);
  const playerMaxMp = 40;
  const [enemyHp, setEnemyHp] = useState(baseEnemyHp);
  const [bossPhase, setBossPhase] = useState<1 | 2>(1);
  const [poisoned, setPoisoned] = useState(false);
  const [quicksandDebuff, setQuicksandDebuff] = useState(false);
  const [hasLeatherPouch, setHasLeatherPouch] = useState(stageIndex > CHAPTER_2_LEATHER_POUCH_STAGE_INDEX);
  const [pouchUsedThisBattle, setPouchUsedThisBattle] = useState(false);
  const [pouchDropped, setPouchDropped] = useState(false);

  const [heroAnim, setHeroAnim] = useState<KnightAnimationKey>('idle');
  const [enemyAnimMode, setEnemyAnimMode] = useState<'idle' | 'walk' | 'attack' | 'hurt' | 'death' | 'transform'>('idle');
  const [deadSettled, setDeadSettled] = useState(false);
  const [activeVfx, setActiveVfx] = useState<Ch2VfxKind>(null);
  const [turn, setTurn] = useState(1);
  const [busy, setBusy] = useState(false);
  const [arenaWidth, setArenaWidth] = useState(520);
  const [battleLog, setBattleLog] = useState<string[]>([
    `Bắt đầu Màn ${stageIndex + 1}/10 — ${getChapter2EnemyName(stageIndex)}`,
  ]);

  const heroX = useRef(new Animated.Value(0)).current;
  const enemyX = useRef(new Animated.Value(0)).current;
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const resetStage = (nextStage: number, keepPouch?: boolean) => {
    clearTimers();
    const kind = getChapter2EnemyKind(nextStage);
    const boss = kind === 'scorpion_boss';
    const elite = kind === 'elite_scorpion';
    const hp = boss ? CHAPTER_2_BOSS_STATS.maxHp : elite ? 95 : kind === 'scorpion' ? 70 : 55;
    setStageIndex(nextStage);
    setPlayerHp(playerMaxHp);
    setPlayerMp(playerMaxMp);
    setEnemyHp(hp);
    setBossPhase(1);
    setPoisoned(false);
    setQuicksandDebuff(false);
    setPouchUsedThisBattle(false);
    setPouchDropped(false);
    if (typeof keepPouch === 'boolean') {
      setHasLeatherPouch(keepPouch);
    } else if (nextStage > CHAPTER_2_LEATHER_POUCH_STAGE_INDEX) {
      setHasLeatherPouch(true);
    }
    setHeroAnim('idle');
    setEnemyAnimMode('idle');
    setDeadSettled(false);
    setActiveVfx(null);
    setTurn(1);
    setBusy(false);
    setBattleLog([`Màn ${nextStage + 1}/10 — ${getChapter2EnemyName(nextStage)}`]);
  };

  const pushLog = (msg: string) => {
    setBattleLog((prev) => [msg, ...prev].slice(0, 6));
  };

  const enemyFrames: readonly SpriteFrame[] = useMemo(() => {
    if (enemyKind === 'mummy') {
      if (enemyAnimMode === 'walk') return CH2_MUMMY_ANIMATIONS.walk;
      if (enemyAnimMode === 'attack') return CH2_MUMMY_ANIMATIONS.attack;
      if (enemyAnimMode === 'hurt') return CH2_MUMMY_ANIMATIONS.hurt;
      if (enemyAnimMode === 'death') {
        return deadSettled
          ? [CH2_MUMMY_ANIMATIONS.death[CH2_MUMMY_ANIMATIONS.death.length - 1]!]
          : CH2_MUMMY_ANIMATIONS.death;
      }
      return CH2_MUMMY_ANIMATIONS.idle;
    }
    if (enemyKind === 'scorpion' || enemyKind === 'elite_scorpion') {
      if (enemyAnimMode === 'walk') return CH2_SCORPION_ANIMATIONS.walk;
      if (enemyAnimMode === 'attack') return CH2_SCORPION_ANIMATIONS.attack;
      if (enemyAnimMode === 'hurt') return CH2_SCORPION_ANIMATIONS.hurt;
      if (enemyAnimMode === 'death') {
        return deadSettled
          ? [CH2_SCORPION_ANIMATIONS.death[CH2_SCORPION_ANIMATIONS.death.length - 1]!]
          : CH2_SCORPION_ANIMATIONS.death;
      }
      return CH2_SCORPION_ANIMATIONS.idle;
    }
    if (enemyAnimMode === 'transform') return CH2_BOSS_ANIMATIONS.transition;
    if (bossPhase === 2) {
      if (enemyAnimMode === 'attack') return CH2_BOSS_ANIMATIONS.phase2QuicksandBreath;
      return CH2_BOSS_ANIMATIONS.phase2Idle;
    }
    if (enemyAnimMode === 'walk') return CH2_BOSS_ANIMATIONS.phase1Walk;
    if (enemyAnimMode === 'attack') return CH2_BOSS_ANIMATIONS.phase1TailThrust;
    return CH2_BOSS_ANIMATIONS.phase1Idle;
  }, [enemyKind, enemyAnimMode, bossPhase]);

  const vfxFrames: readonly SpriteFrame[] | null = useMemo(() => {
    if (activeVfx === 'venom') return CH2_BOSS_VFX.venomDroplet;
    if (activeVfx === 'quicksand') return CH2_BOSS_VFX.quicksandPool;
    if (activeVfx === 'sand_slash') return CH2_BOSS_VFX.sandSlash;
    if (activeVfx === 'death_explosion') return CH2_BOSS_VFX.deathExplosion;
    return null;
  }, [activeVfx]);

  const runEnemyTurn = (currentEnemyHp: number, currentPhase: 1 | 2, isPoisonedNow: boolean) => {
    if (currentEnemyHp <= 0) {
      setEnemyAnimMode('death');
      const settleTimer = setTimeout(() => setDeadSettled(true), 700);
      timersRef.current.push(settleTimer);
      setUnlockedStageIndex((prev) =>
        Math.min(CHAPTER_2_STAGE_COUNT - 1, Math.max(prev, stageIndex + 1)),
      );
      if (isBoss) {
        setActiveVfx('death_explosion');
        const vfxTimer = setTimeout(() => setActiveVfx(null), 600);
        timersRef.current.push(vfxTimer);
      }
      if (stageIndex === CHAPTER_2_LEATHER_POUCH_STAGE_INDEX && !hasLeatherPouch) {
        setHasLeatherPouch(true);
        setPouchDropped(true);
        pushLog('Bọ Cạp Tinh Anh gục ngã! Rơi ra Túi Da giải độc.');
      } else {
        pushLog(`${getChapter2EnemyName(stageIndex)} đã bị đánh bại!`);
      }
      setBusy(false);
      return;
    }

    const t1 = setTimeout(() => {
      const dashDistance = Math.max(220, arenaWidth - 220);
      setEnemyAnimMode('walk');
      Animated.timing(enemyX, {
        toValue: -dashDistance,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();

      const tStrike = setTimeout(() => {
        setEnemyAnimMode('attack');
        const rawDmg = Math.max(4, baseEnemyAtk - 4);
        let poisonTick = 0;
        let nextPoisoned = isPoisonedNow;

        if (isBoss && currentPhase === 1) {
          setActiveVfx('venom');
          nextPoisoned = true;
          setPoisoned(true);
          pushLog(`Boss tung Độc Tố! Bạn bị trúng độc (-${CHAPTER_2_BOSS_STATS.poisonDamagePerTurn} HP/lượt).`);
        } else if (isBoss && currentPhase === 2) {
          setActiveVfx('quicksand');
          setQuicksandDebuff(true);
          pushLog('Boss kích hoạt Cát Lún! Sát thương Skill lượt tới bị giảm.');
        } else {
          setActiveVfx('sand_slash');
        }

        if (nextPoisoned) {
          poisonTick = CHAPTER_2_BOSS_STATS.poisonDamagePerTurn;
        }

        setPlayerHp((hp) => Math.max(0, hp - rawDmg - poisonTick));
        setTurn((t) => t + 1);

        const tReturn = setTimeout(() => {
          setEnemyAnimMode('walk');
          setActiveVfx(null);
          Animated.timing(enemyX, {
            toValue: 0,
            duration: 200,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }).start(() => {
            setEnemyAnimMode('idle');
            setBusy(false);
          });
        }, 500);
        timersRef.current.push(tReturn);
      }, 220);
      timersRef.current.push(tStrike);
    }, 180);
    timersRef.current.push(t1);
  };

  const handlePlayerAction = (kind: 'attack' | 'skill') => {
    if (busy || enemyHp <= 0 || playerHp <= 0) return;
    if (kind === 'skill' && playerMp < 8) {
      pushLog('Không đủ MP để dùng Skill (cần 8 MP).');
      return;
    }

    setBusy(true);
    setHeroAnim('walk');
    if (kind === 'skill') {
      setPlayerMp((mp) => Math.max(0, mp - 8));
    }

    const dashDistance = Math.max(220, arenaWidth - 220);
    Animated.timing(heroX, {
      toValue: dashDistance,
      duration: 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();

    const tStrike = setTimeout(() => {
      setHeroAnim(kind === 'skill' ? 'heavySlash' : 'normalSlash');

      let dmg = kind === 'skill' ? 34 : 20;
      if (kind === 'skill' && quicksandDebuff) {
        dmg = Math.round(dmg * CHAPTER_2_BOSS_STATS.quicksandSkillMultiplier);
        setQuicksandDebuff(false);
        pushLog(`Cát Lún làm yếu Skill! Chỉ gây ${dmg} sát thương.`);
      } else {
        pushLog(`Bạn dùng ${kind === 'skill' ? 'Skill' : 'Đánh thường'} gây ${dmg} sát thương.`);
      }

      const nextHp = Math.max(0, enemyHp - dmg);
      setEnemyHp(nextHp);
      setEnemyAnimMode('hurt');

      let nextPhase = bossPhase;
      if (isBoss && bossPhase === 1 && nextHp > 0 && nextHp <= CHAPTER_2_BOSS_STATS.maxHp * 0.5) {
        nextPhase = 2;
        setBossPhase(2);
        setEnemyAnimMode('transform');
        pushLog('Boss còn dưới 50% HP — Chuyển sang Phase 2: CÁT LÚN!');
      }

      const strikeDurationMs = kind === 'skill' ? 720 : 480;
      const tReturn = setTimeout(() => {
        setHeroAnim('walk');
        Animated.timing(heroX, {
          toValue: 0,
          duration: 200,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }).start(() => {
          setHeroAnim('idle');
          runEnemyTurn(nextHp, nextPhase, poisoned);
        });
      }, strikeDurationMs);
      timersRef.current.push(tReturn);
    }, 220);
    timersRef.current.push(tStrike);
  };

  const handleUseLeatherPouch = () => {
    if (busy || !hasLeatherPouch || pouchUsedThisBattle || !poisoned) return;
    setPouchUsedThisBattle(true);
    setPoisoned(false);
    pushLog('Dùng Túi Da! Đã giải sạch trạng thái Trúng Độc.');
  };

  const victory = enemyHp <= 0;
  const defeat = playerHp <= 0;

  return (
    <Panel style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <AppText variant="label" color={colors.gold}>
            CHƯƠNG 2 · MÀN {stageIndex + 1} / {CHAPTER_2_STAGE_COUNT}
          </AppText>
          <AppText variant="heading" color={colors.ivory}>
            {getChapter2EnemyName(stageIndex)}
            {isBoss ? ` · Phase ${bossPhase}` : ''}
          </AppText>
        </View>
        {onExit ? (
          <Button label="Quay lại" onPress={onExit} />
        ) : null}
      </View>

      <View style={styles.stagePills}>
        {Array.from({ length: CHAPTER_2_STAGE_COUNT }, (_, idx) => {
          const active = idx === stageIndex;
          const locked = idx > unlockedStageIndex;
          return (
            <Pressable
              key={idx}
              disabled={locked}
              onPress={() => resetStage(idx)}
              style={[
                styles.stagePill,
                active ? styles.stagePillActive : null,
                locked ? styles.stagePillLocked : null,
              ]}
            >
              <AppText
                variant="caption"
                color={active ? colors.background : locked ? colors.faint : colors.parchmentDim}
              >
                {idx + 1}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <View
        style={styles.arenaBox}
        onLayout={(e) => setArenaWidth(e.nativeEvent.layout.width)}
      >
        <Image source={mapSource} style={styles.mapBg} resizeMode="cover" />
        <View style={styles.hudOverlay}>
          <View style={styles.statBox}>
            <AppText variant="caption" color={colors.ivory}>
              Bạn: {playerHp}/{playerMaxHp} HP · {playerMp}/{playerMaxMp} MP
            </AppText>
            {poisoned ? (
              <AppText variant="caption" color="#7ef29d">
                TRÚNG ĐỘC (-{CHAPTER_2_BOSS_STATS.poisonDamagePerTurn} HP/lượt)
              </AppText>
            ) : null}
            {quicksandDebuff ? (
              <AppText variant="caption" color="#f5c469">
                CÁT LÚN (Skill lượt tới giảm sát thương)
              </AppText>
            ) : null}
          </View>
          <View style={styles.statBox}>
            <AppText variant="caption" color={colors.ivory}>
              {getChapter2EnemyName(stageIndex)}: {enemyHp}/{baseEnemyHp} HP
            </AppText>
            <View style={styles.hpBarTrack}>
              <View
                style={[
                  styles.hpBarRedFill,
                  { width: `${Math.max(0, Math.min(100, (enemyHp / baseEnemyHp) * 100))}%` },
                ]}
              />
            </View>
            <AppText variant="caption" color={colors.parchmentDim}>
              ATK {baseEnemyAtk} · DEF {baseEnemyDef} · Lượt {turn}
            </AppText>
          </View>
        </View>

        <View style={styles.combatantsRow}>
          <Animated.View style={{ transform: [{ translateX: heroX }] }}>
            <PixelSprite
              frames={KNIGHT_ANIMATIONS[heroAnim]}
              scale={1.1}
              fps={heroAnim === 'heavySlash' ? 10 : 6}
            />
          </Animated.View>

          {vfxFrames ? (
            <View style={styles.vfxCenter}>
              <PixelSprite frames={vfxFrames} scale={1.1} fps={8} />
            </View>
          ) : null}

          <Animated.View style={[styles.enemyGroup, { transform: [{ translateX: enemyX }] }]}>
            {Array.from({ length: enemyCount }, (_, idx) => {
              const aliveCount = enemyHp <= 0 ? 0 : Math.ceil((enemyHp / baseEnemyHp) * enemyCount);
              const isDead = idx >= aliveCount;
              const deadFrame =
                enemyKind === 'mummy'
                  ? [CH2_MUMMY_ANIMATIONS.death[CH2_MUMMY_ANIMATIONS.death.length - 1]!]
                  : enemyKind === 'scorpion' || enemyKind === 'elite_scorpion'
                    ? [CH2_SCORPION_ANIMATIONS.death[CH2_SCORPION_ANIMATIONS.death.length - 1]!]
                    : enemyFrames;
              return (
                <PixelSprite
                  key={idx}
                  frames={isDead && deadSettled ? deadFrame : enemyFrames}
                  scale={isBoss ? 1.15 : enemyCount > 2 ? 0.82 : 1.0}
                  fps={5}
                  flipX
                />
              );
            })}
          </Animated.View>
        </View>

        {pouchDropped ? (
          <View style={styles.dropBanner}>
            <Image source={CH2_UI_ASSETS.leatherPouch} style={styles.pouchIcon} />
            <AppText variant="caption" color={colors.gold}>
              Nhận được Túi Da (Giải độc 1 lần/trận Boss)
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.actionsRow}>
        <Button
          label="Đánh thường"
          onPress={() => handlePlayerAction('attack')}
          disabled={busy || victory || defeat}
        />
        <Button
          label="Skill (8 MP)"
          onPress={() => handlePlayerAction('skill')}
          disabled={busy || victory || defeat || playerMp < 8}
        />
        {hasLeatherPouch ? (
          <Button
            label={pouchUsedThisBattle ? 'Túi Da (Đã dùng)' : 'Dùng Túi Da'}
            onPress={handleUseLeatherPouch}
            disabled={busy || pouchUsedThisBattle || !poisoned || victory || defeat}
          />
        ) : null}
        {victory && stageIndex < CHAPTER_2_STAGE_COUNT - 1 ? (
          <Button
            label={`Sang Màn ${stageIndex + 2}`}
            onPress={() => resetStage(stageIndex + 1, hasLeatherPouch)}
          />
        ) : null}
        {(victory || defeat) ? (
          <Button label="Đấu lại màn này" onPress={() => resetStage(stageIndex, hasLeatherPouch)} />
        ) : null}
      </View>

      <View style={styles.logBox}>
        {battleLog.map((line, i) => (
          <AppText key={i} variant="caption" color={i === 0 ? colors.gold : colors.parchmentDim}>
            • {line}
          </AppText>
        ))}
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stagePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  stagePill: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  stagePillActive: {
    backgroundColor: colors.gold,
  },
  stagePillLocked: {
    opacity: 0.4,
  },
  arenaBox: {
    height: 260,
    borderRadius: radius.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.lineStrong,
    justifyContent: 'space-between',
    padding: spacing.sm,
    position: 'relative',
  },
  mapBg: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  hudOverlay: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  statBox: {
    backgroundColor: 'rgba(11, 13, 20, 0.78)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    gap: 2,
  },
  hpBarTrack: {
    width: 160,
    height: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#5a4a32',
    backgroundColor: '#231715',
    overflow: 'hidden',
  },
  hpBarRedFill: {
    height: '100%',
    backgroundColor: '#d93838',
  },
  combatantsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  enemyGroup: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  vfxCenter: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 28,
  },
  dropBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(11, 13, 20, 0.85)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    alignSelf: 'center',
  },
  pouchIcon: {
    width: 22,
    height: 22,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  logBox: {
    gap: 2,
    paddingTop: spacing.xs,
  },
});
