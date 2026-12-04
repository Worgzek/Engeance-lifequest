import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { Button, Panel, Screen } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { CAMPAIGN_SKILL_MP_COST } from '@/domain/rules';
import type { CampaignAction } from '@/domain/types';
import type {
  BossAnimationKey,
  BossVfxKey,
  CultistAnimationKey,
  KnightAnimationKey,
} from '@/features/campaign/boss/bossAssets';
import { BossArena } from '@/features/campaign/boss/BossArena';
import { BossHud } from '@/features/campaign/boss/BossHud';
import {
  BOSS_HALF_HP_ITEM_RATIO,
  BOSS_PHASE_2_HP_RATIO,
  CHAPTER_1_COUNTER_ITEM,
  CHAPTER_1_STAGE_COUNT,
  computeAliveCultists,
  createDemoStageState,
  extractBattleBossHints,
  getChapter1CultistCount,
  isChapter1BossStage,
  type BossCombatViewState,
  type BossPhase,
} from '@/features/campaign/boss/bossStateAdapter';
import { SpecialItemButton } from '@/features/campaign/boss/SpecialItemButton';
import { performCampaignAction } from '@/game/commands/performCampaignAction';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { useCampaignStore } from '@/stores/campaignStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useSkillStore } from '@/stores/skillStore';
import { colors, spacing } from '@/theme';

const DEMO_FALLBACK_SKILLS = ['power_strike', 'cleave'] as const;

export function BattleScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isMobile } = useLayoutMode();
  const battle = useCampaignStore((state) => state.battle);
  const rewards = useCampaignStore((state) => state.lastRewards);
  const character = usePlayerStore((state) => state.character);
  const equippedActiveIds = useSkillStore((state) => state.equippedActiveIds);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [demoStageIndex, setDemoStageIndex] = useState(CHAPTER_1_STAGE_COUNT - 1);
  const [demoState, setDemoState] = useState<BossCombatViewState>(() =>
    createDemoStageState(CHAPTER_1_STAGE_COUNT - 1),
  );
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(
    equippedActiveIds[0] ?? DEMO_FALLBACK_SKILLS[0],
  );
  const [enemyAdvancing, setEnemyAdvancing] = useState(false);

  // Visual overlay state used for real store battles while awaiting Minh & Hieu's extended battle fields.
  const [localPhase, setLocalPhase] = useState<BossPhase>(1);
  const [localShielded, setLocalShielded] = useState(false);
  const [localCounterUnlocked, setLocalCounterUnlocked] = useState(false);
  const [localCounterCharges, setLocalCounterCharges] = useState(0);
  const [localHeroAnim, setLocalHeroAnim] = useState<KnightAnimationKey>('idle');
  const [localAnim, setLocalAnim] = useState<BossAnimationKey>('phase1Idle');
  const [localCultistAnim, setLocalCultistAnim] = useState<CultistAnimationKey>('idle');
  const [localVfx, setLocalVfx] = useState<BossVfxKey | null>(null);
  const [localDialogue, setLocalDialogue] = useState<string | null>(null);
  const [localFloating, setLocalFloating] = useState<string | null>(null);
  const [localFloatingTone, setLocalFloatingTone] = useState<'blocked' | 'break' | 'crit' | 'enemy'>('crit');

  const [shakeKey, setShakeKey] = useState(0);
  const [flashKey, setFlashKey] = useState(0);
  const [playerLungeKey, setPlayerLungeKey] = useState(0);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const startDemoStage = useCallback(
    (stageIndex: number) => {
      clearTimers();
      setBusy(false);
      setEnemyAdvancing(false);
      setError(null);
      setDemoStageIndex(stageIndex);
      setDemoState(createDemoStageState(stageIndex));
      setShakeKey(0);
      setFlashKey(0);
      setPlayerLungeKey(0);
    },
    [clearTimers],
  );

  const resetRealOverlay = useCallback(
    (stageIndex: number) => {
      clearTimers();
      setEnemyAdvancing(false);
      const hasBoss = isChapter1BossStage(stageIndex);
      setLocalPhase(1);
      setLocalShielded(false);
      setLocalCounterUnlocked(false);
      setLocalCounterCharges(0);
      setLocalHeroAnim('idle');
      setLocalAnim('phase1Idle');
      setLocalCultistAnim('idle');
      setLocalVfx(null);
      setLocalDialogue(
        hasBoss ? 'Thử xem kiếm của ngươi đủ sức chạm vào ta không!' : null,
      );
      setLocalFloating(null);
    },
    [clearTimers],
  );

  useEffect(() => {
    if (battle) {
      resetRealOverlay(battle.stageIndex);
    }
  }, [battle?.stageId, resetRealOverlay]);

  const activeModeDemo = demoMode || !battle;

  if (!battle && !demoMode) {
    return (
      <Screen>
        <DestinationHeader
          eyebrow={t('campaign.eyebrow')}
          title={t('campaign.battleTitle')}
          subtitle={t('campaign.errors.noBattle')}
        />
        <View style={styles.emptyActions}>
          <Button
            label="Chơi thử Chương 1 (Ải 1 → Ải 5 Boss 3 Phase)"
            onPress={() => {
              startDemoStage(0);
              setDemoMode(true);
            }}
          />
          <Button
            tone="secondary"
            label="Vào thẳng Ải 5 · Trùm cuối (3 Phase)"
            onPress={() => {
              startDemoStage(CHAPTER_1_STAGE_COUNT - 1);
              setDemoMode(true);
            }}
          />
          <Button
            tone="secondary"
            label={t('campaign.backToRoad')}
            onPress={() => router.replace('/campaign')}
          />
        </View>
      </Screen>
    );
  }

  const skillList: readonly string[] =
    activeModeDemo && equippedActiveIds.length === 0 ? DEMO_FALLBACK_SKILLS : equippedActiveIds;
  const activeSkillId =
    selectedSkillId && skillList.includes(selectedSkillId)
      ? selectedSkillId
      : (skillList[0] ?? null);
  const skillLabel = activeSkillId
    ? t(`skills.${activeSkillId}.name`, {
        defaultValue: activeSkillId === 'cleave' ? 'Chém Quét' : 'Đòn Nặng',
      })
    : t('campaign.actions.noSkill');

  const hints = battle ? extractBattleBossHints(battle) : {};
  const realStageIndex = battle?.stageIndex ?? 0;
  const realCultistTotal = getChapter1CultistCount(realStageIndex);
  const realHasBoss = isChapter1BossStage(realStageIndex);
  const realCultistAlive = battle
    ? computeAliveCultists(realCultistTotal, battle.enemy.hp, battle.enemy.maxHp)
    : 0;

  const viewState: BossCombatViewState = activeModeDemo
    ? demoState
    : {
        isDemo: false,
        stageIndex: realStageIndex,
        hasBoss: realHasBoss,
        cultistTotal: realCultistTotal,
        cultistAlive: realCultistAlive,
        cultistAnim: localCultistAnim,
        bossName: t(battle!.enemy.nameKey),
        bossHp: battle!.enemy.hp,
        bossMaxHp: battle!.enemy.maxHp,
        playerHp: battle!.player.hp,
        playerMaxHp: battle!.player.maxHp,
        playerMp: battle!.player.mp,
        playerMaxMp: battle!.player.maxMp,
        phase: hints.phase ?? localPhase,
        isShielded: hints.isShielded ?? localShielded,
        counterUnlocked: localCounterUnlocked,
        heroAnim: localHeroAnim,
        bossAnim: localAnim,
        activeVfx: localVfx,
        dialogue: hints.dialogue !== undefined ? hints.dialogue : localDialogue,
        floatingText: localFloating,
        floatingTone: localFloatingTone,
        outcome: battle!.outcome,
        turn: battle!.turn,
        counterItem: {
          ...CHAPTER_1_COUNTER_ITEM,
          charges: hints.counterCharges ?? localCounterCharges,
        },
        log: battle!.log.map((line) =>
          t(line, { enemy: t(battle!.enemy.nameKey), skill: skillLabel }),
        ),
      };

  const ongoing = viewState.outcome === 'ongoing';
  const canSkill = viewState.isDemo
    ? viewState.playerMp >= CAMPAIGN_SKILL_MP_COST
    : viewState.playerMp >= CAMPAIGN_SKILL_MP_COST && equippedActiveIds.length > 0;

  const triggerCounterBreakClimax = (isDemoRun: boolean) => {
    setBusy(true);
    setPlayerLungeKey((k) => k + 1);
    setShakeKey((k) => k + 1);
    setFlashKey((k) => k + 1);

    if (isDemoRun) {
      setDemoState((prev) => ({
        ...prev,
        isShielded: false,
        phase: 'transition_p3',
        heroAnim: 'heavySlash',
        bossAnim: 'transition',
        activeVfx: 'fireSlash',
        bossHp: Math.max(1, prev.bossHp - 220),
        floatingText: '💥 VỠ KHIÊN! -220',
        floatingTone: 'break',
        dialogue: 'Không thể nào! Ngươi có Ấn Phá Khiên Cổ Vật?!',
        counterItem: { ...prev.counterItem, charges: 0 },
        turn: prev.turn + 1,
        log: [
          ...prev.log,
          'Bạn kích hoạt Ấn Phá Khiên — Hộ Thuẫn Cổ vỡ tan (-220 HP)!',
          'Vệ Thần Hắc Hỏa gầm thét, bùng cháy tiến vào Phase 3!',
        ],
      }));

      schedule(() => {
        setDemoState((prev) => ({
          ...prev,
          heroAnim: 'idle',
          phase: 3,
          bossAnim: 'phase2Idle',
          activeVfx: null,
          dialogue: 'Được lắm! Hãy nếm thử ngọn lửa Hắc Hỏa Phase 3!',
        }));
        setBusy(false);
      }, 950);
    } else {
      setLocalShielded(false);
      setLocalCounterCharges(0);
      setLocalPhase('transition_p3');
      setLocalHeroAnim('heavySlash');
      setLocalAnim('transition');
      setLocalVfx('fireSlash');
      setLocalFloating('💥 VỠ KHIÊN!');
      setLocalFloatingTone('break');
      setLocalDialogue('Không thể nào! Ngươi đã phá vỡ Hộ Thuẫn Cổ?!');

      schedule(() => {
        setLocalHeroAnim('idle');
        setLocalPhase(3);
        setLocalAnim('phase2Idle');
        setLocalVfx(null);
        setLocalDialogue('Được lắm! Hãy nếm thử ngọn lửa Phase 3!');
        setBusy(false);
      }, 950);
    }
  };

  const runDemoEnemyStrike = (
    hasBoss: boolean,
    phaseAfterHit: BossPhase,
    dmgToPlayer: number,
    attackAnim: BossAnimationKey,
    vfxAfterHit: BossVfxKey | null,
    postDialogue: string | null,
  ) => {
    const walkAnim: BossAnimationKey = phaseAfterHit === 3 ? 'phase2Walk' : 'phase1Walk';

    // Step 1: Enemy walks forward toward Knight
    setEnemyAdvancing(true);
    setDemoState((prev) => ({
      ...prev,
      heroAnim: 'idle',
      cultistAnim: hasBoss ? 'idle' : 'walk',
      bossAnim: hasBoss ? walkAnim : prev.bossAnim,
    }));

    // Step 2: Enemy reaches Knight and strikes
    schedule(() => {
      setShakeKey((k) => k + 1);
      setDemoState((prev) => {
        const nextPlayerHp = Math.max(0, prev.playerHp - dmgToPlayer);
        return {
          ...prev,
          heroAnim: nextPlayerHp <= 0 ? 'death' : 'hurt',
          cultistAnim: hasBoss ? 'idle' : 'slash',
          bossAnim: hasBoss ? attackAnim : prev.bossAnim,
          activeVfx: vfxAfterHit,
          playerHp: nextPlayerHp,
          outcome: nextPlayerHp <= 0 ? 'defeat' : 'ongoing',
          turn: prev.turn + 1,
          floatingText: `-${dmgToPlayer} HP`,
          floatingTone: 'enemy',
          dialogue: postDialogue ?? prev.dialogue,
        };
      });

      // Step 3: Enemy walks back to formation
      schedule(() => {
        setEnemyAdvancing(false);
        setDemoState((prev) => ({
          ...prev,
          cultistAnim: hasBoss ? 'idle' : 'walk',
          bossAnim: hasBoss ? walkAnim : prev.bossAnim,
          activeVfx: null,
        }));

        schedule(() => {
          setDemoState((prev) => ({
            ...prev,
            heroAnim: prev.outcome === 'defeat' ? 'death' : 'idle',
            cultistAnim: 'idle',
            bossAnim: hasBoss ? (phaseAfterHit === 3 ? 'phase2Idle' : 'phase1Idle') : prev.bossAnim,
          }));
          setBusy(false);
        }, 280);
      }, 380);
    }, 320);
  };

  const handleDemoAction = (action: CampaignAction) => {
    if (action === 'run') {
      setDemoState((prev) => ({
        ...prev,
        heroAnim: 'walk',
        outcome: 'fled',
        log: [...prev.log, 'Bạn đã rút lui khỏi đấu trường.'],
      }));
      return;
    }

    setBusy(true);
    setPlayerLungeKey((k) => k + 1);
    const knightStrikeAnim: KnightAnimationKey = action === 'skill' ? 'heavySlash' : 'normalSlash';

    // Stages 1-4: Cultist mini-monster wave combat
    if (!demoState.hasBoss) {
      const dmg = action === 'skill' ? 140 : 85;
      const mpCost = action === 'skill' ? CAMPAIGN_SKILL_MP_COST : 0;
      const nextHp = Math.max(0, demoState.bossHp - dmg);
      const defeated = nextHp <= 0;
      const nextAlive = computeAliveCultists(demoState.cultistTotal, nextHp, demoState.bossMaxHp);
      const droppedCount = Math.max(0, demoState.cultistAlive - nextAlive);

      if (action === 'skill') {
        setFlashKey((k) => k + 1);
      }
      setShakeKey((k) => k + 1);

      setDemoState((prev) => ({
        ...prev,
        bossHp: nextHp,
        playerMp: Math.max(0, prev.playerMp - mpCost),
        heroAnim: knightStrikeAnim,
        cultistAlive: nextAlive,
        cultistAnim: droppedCount > 0 || defeated ? 'death' : 'idle',
        activeVfx: action === 'skill' ? 'fireSlash' : null,
        floatingText: action === 'skill' ? `ĐÁNH NẶNG! -${dmg}` : `ĐÁNH THƯỜNG -${dmg}`,
        floatingTone: 'crit',
        dialogue: defeated
          ? null
          : droppedCount > 0
            ? `Hạ gục ${droppedCount} Tín Đồ! Còn ${nextAlive} tên!`
            : null,
        outcome: defeated ? 'victory' : 'ongoing',
        log: [
          ...prev.log,
          `${action === 'skill' ? skillLabel : 'Đánh thường'} gây ${dmg} sát thương (còn ${nextAlive}/${prev.cultistTotal} quái).`,
        ],
      }));

      schedule(() => {
        if (defeated) {
          setDemoState((prev) => ({
            ...prev,
            activeVfx: null,
            heroAnim: 'idle',
            cultistAnim: 'idle',
            log: [...prev.log, `Thắng Ải ${prev.stageIndex + 1}! Sẵn sàng tiến vào Ải tiếp theo.`],
          }));
          setBusy(false);
          return;
        }

        const enemyCounterDmg = Math.min(28, 6 + nextAlive * 3);
        runDemoEnemyStrike(false, 1, enemyCounterDmg, 'phase1HeavyCleave', null, null);
      }, 450);
      return;
    }

    // Stage 5 Boss: 3-Phase Logic
    // Phase 1: Normal (no shield) -> drop <= 72% transitions to Phase 2 (Shield ON)
    // Phase 2: Shield ON -> drop <= 50% unlocks & gives Ấn Phá Khiên!
    // Phase 3: Shield broken -> full damage to victory!
    const mpCost = action === 'skill' ? CAMPAIGN_SKILL_MP_COST : 0;
    const isPhase2Protected = demoState.phase === 2 && demoState.isShielded;
    const dmg = isPhase2Protected
      ? demoState.counterUnlocked
        ? 8
        : action === 'skill'
          ? 125
          : 80
      : demoState.phase === 3
        ? action === 'skill'
          ? 270
          : 170
        : action === 'skill'
          ? 200
          : 130;

    const rawNextHp = Math.max(0, demoState.bossHp - dmg);
    const phase2Threshold = Math.round(demoState.bossMaxHp * BOSS_PHASE_2_HP_RATIO);
    const halfHpThreshold = Math.round(demoState.bossMaxHp * BOSS_HALF_HP_ITEM_RATIO);

    const enteringPhase2 = demoState.phase === 1 && rawNextHp <= phase2Threshold;
    const unlockingItemAtHalfHp =
      (demoState.phase === 2 || enteringPhase2) &&
      !demoState.counterUnlocked &&
      rawNextHp <= halfHpThreshold;

    const clampedBossHp =
      isPhase2Protected && demoState.counterUnlocked ? Math.max(1, rawNextHp) : rawNextHp;
    const bossDefeated = demoState.phase === 3 && clampedBossHp <= 0;

    setShakeKey((k) => k + 1);
    if (action === 'skill' || enteringPhase2 || unlockingItemAtHalfHp) {
      setFlashKey((k) => k + 1);
    }

    const nextLogs = [
      ...demoState.log,
      isPhase2Protected && demoState.counterUnlocked
        ? `Khiên Cổ chặn sát thương (-${dmg} HP) — Hãy dùng Ấn Phá Khiên!`
        : `${action === 'skill' ? skillLabel : 'Đánh thường'} gây ${dmg} sát thương lên Boss!`,
    ];
    if (enteringPhase2) {
      nextLogs.push('Boss tụt dưới 72% máu — Bùng năng lượng tiến vào Phase 2 & BẬT KHIÊN!');
    }
    if (unlockingItemAtHalfHp) {
      nextLogs.push('🎁 Boss chạm 50% máu! Bạn nhận được Vật phẩm đặc biệt: Ấn Phá Khiên!');
    }

    setDemoState((prev) => ({
      ...prev,
      bossHp: clampedBossHp,
      playerMp: Math.max(0, prev.playerMp - mpCost),
      heroAnim: knightStrikeAnim,
      phase: enteringPhase2 ? 'transition_p2' : prev.phase,
      isShielded: enteringPhase2 ? true : prev.isShielded,
      counterUnlocked: unlockingItemAtHalfHp ? true : prev.counterUnlocked,
      counterItem: unlockingItemAtHalfHp
        ? { ...prev.counterItem, charges: 1 }
        : prev.counterItem,
      bossAnim: enteringPhase2
        ? 'transition'
        : bossDefeated
          ? 'phase2MeteorLeap'
          : prev.phase === 3
            ? 'phase2FlameTripleSlash'
            : prev.isShielded
              ? 'phase1ShieldSlam'
              : 'phase1Idle',
      activeVfx: enteringPhase2
        ? 'fireSlash'
        : bossDefeated
          ? 'meteorImpact'
          : action === 'skill'
            ? 'fireSlash'
            : null,
      floatingText: unlockingItemAtHalfHp
        ? '🎁 NHẬN ẤN PHÁ KHIÊN!'
        : enteringPhase2
          ? '🛡️ PHASE 2 · BẬT KHIÊN!'
          : isPhase2Protected && demoState.counterUnlocked
            ? `BỊ CHẶN! -${dmg}`
            : action === 'skill'
              ? `ĐÁNH NẶNG! -${dmg}`
              : `-${dmg} HP`,
      floatingTone: unlockingItemAtHalfHp
        ? 'break'
        : isPhase2Protected && demoState.counterUnlocked
          ? 'blocked'
          : 'crit',
      dialogue: bossDefeated
        ? 'Á... Ngọn lửa của ta... đã tắt...'
        : unlockingItemAtHalfHp
          ? 'Khoan đã... Thứ ánh sáng gì vừa rơi ra từ giáp của ta?!'
          : enteringPhase2
            ? 'Đủ rồi! Hộ Thuẫn Cổ Đại — BẬT!'
            : prev.dialogue,
      outcome: bossDefeated ? 'victory' : 'ongoing',
      log: nextLogs,
    }));

    schedule(() => {
      if (bossDefeated) {
        setDemoState((prev) => ({
          ...prev,
          heroAnim: 'idle',
          activeVfx: null,
          log: [...prev.log, 'CHIẾN THẮNG CHƯƠNG 1! Bạn đã hạ gục Vệ Thần Hắc Hỏa!'],
        }));
        setBusy(false);
        return;
      }

      const settledPhase: BossPhase = enteringPhase2 ? 2 : demoState.phase;
      if (enteringPhase2) {
        setDemoState((prev) => ({
          ...prev,
          phase: 2,
          isShielded: true,
        }));
      }

      const counterDmg = settledPhase === 3 ? 26 : settledPhase === 2 ? 20 : 14;
      const bossAttackAnim: BossAnimationKey =
        settledPhase === 3
          ? 'phase2FlameTripleSlash'
          : settledPhase === 2
            ? 'phase1ShieldSlam'
            : 'phase1HeavyCleave';
      const bossAttackVfx: BossVfxKey | null = settledPhase === 3 ? 'fireTrail' : null;

      runDemoEnemyStrike(true, settledPhase, counterDmg, bossAttackAnim, bossAttackVfx, null);
    }, enteringPhase2 ? 680 : 480);
  };

  const act = async (action: CampaignAction, skillId?: string) => {
    if (viewState.isDemo) {
      handleDemoAction(action);
      return;
    }

    setBusy(true);
    setError(null);
    setPlayerLungeKey((k) => k + 1);
    setLocalHeroAnim(
      action === 'run' ? 'walk' : action === 'skill' ? 'heavySlash' : 'normalSlash',
    );
    try {
      const next = await performCampaignAction(action, skillId);
      const ratio = next.enemy.maxHp > 0 ? next.enemy.hp / next.enemy.maxHp : 1;

      if (!realHasBoss) {
        setShakeKey((k) => k + 1);
        setLocalCultistAnim(next.outcome === 'victory' ? 'death' : 'walk');
        setLocalVfx(action === 'skill' ? 'fireSlash' : null);
        setLocalFloating(action === 'skill' ? 'ĐÁNH NẶNG!' : 'ĐÁNH THƯỜNG!');
        setLocalFloatingTone('crit');
      } else {
        const shouldEnterP2 = localPhase === 1 && ratio <= BOSS_PHASE_2_HP_RATIO;
        const shouldUnlockItem = !localCounterUnlocked && ratio <= BOSS_HALF_HP_ITEM_RATIO;
        if (shouldEnterP2) {
          setLocalPhase(2);
          setLocalShielded(true);
          setLocalAnim('transition');
          setLocalDialogue('Đủ rồi! Hộ Thuẫn Cổ Đại — BẬT!');
        }
        if (shouldUnlockItem) {
          setLocalCounterUnlocked(true);
          setLocalCounterCharges(1);
          setLocalFloating('🎁 NHẬN ẤN PHÁ KHIÊN!');
          setLocalFloatingTone('break');
        } else {
          setLocalFloating(action === 'skill' ? 'ĐÁNH NẶNG!' : 'ĐÁNH THƯỜNG!');
          setLocalFloatingTone('crit');
        }
        setShakeKey((k) => k + 1);
        setLocalVfx(action === 'skill' ? 'fireSlash' : null);
      }

      if (next.outcome === 'defeat') {
        setLocalHeroAnim('death');
      } else if (next.outcome === 'ongoing') {
        setEnemyAdvancing(true);
        if (!realHasBoss) {
          setLocalCultistAnim('walk');
        } else {
          setLocalAnim(localPhase === 3 ? 'phase2Walk' : 'phase1Walk');
        }

        schedule(() => {
          setLocalHeroAnim('hurt');
          if (!realHasBoss) {
            setLocalCultistAnim('slash');
          } else {
            setLocalAnim(
              localPhase === 3
                ? 'phase2FlameTripleSlash'
                : localShielded
                  ? 'phase1ShieldSlam'
                  : 'phase1HeavyCleave',
            );
          }

          schedule(() => {
            setEnemyAdvancing(false);
            setLocalHeroAnim('idle');
            setLocalAnim(localPhase === 3 ? 'phase2Idle' : 'phase1Idle');
            setLocalCultistAnim('idle');
            setLocalVfx(null);
          }, 340);
        }, 320);
      } else {
        setLocalHeroAnim('idle');
      }
    } catch (caught: unknown) {
      setLocalHeroAnim('idle');
      const message = caught instanceof Error ? caught.message : '';
      if (message === 'not_enough_mp') {
        setError(t('campaign.errors.notEnoughMp'));
      } else if (message === 'skill_equip_invalid') {
        setError(t('campaign.errors.noEquippedSkill'));
      } else {
        setError(t('campaign.errors.actionFailed'));
      }
    } finally {
      setBusy(false);
    }
  };

  const onUseCounterItem = () => {
    if (busy || !viewState.hasBoss || viewState.counterItem.charges <= 0 || !ongoing) {
      return;
    }
    triggerCounterBreakClimax(viewState.isDemo);
  };

  const playerDisplayName = character?.name ?? t('campaign.combat.you');
  const hasNextDemoStage = viewState.isDemo && viewState.stageIndex < CHAPTER_1_STAGE_COUNT - 1;

  return (
    <Screen>
      <View style={styles.topToolbar}>
        <View style={styles.topHeaderWrap}>
          <DestinationHeader
            eyebrow={t('campaign.eyebrow')}
            title={
              viewState.isDemo
                ? `Chương 1 · Ải ${viewState.stageIndex + 1}/5${viewState.hasBoss ? ' (Trùm cuối)' : ''}`
                : t('campaign.battleTitle')
            }
            subtitle={
              viewState.isDemo
                ? `Lượt ${viewState.turn} · ${viewState.hasBoss ? 'Boss 3 Phase' : `${viewState.cultistTotal} Quái Mini`}`
                : t('campaign.battleSubtitle', {
                    chapter: String(battle?.chapterIndex ?? 1),
                    stage: String((battle?.stageIndex ?? 0) + 1),
                  })
            }
          />
        </View>
        <View style={styles.toolbarButtons}>
          {battle ? (
            <Button
              tone="secondary"
              label={demoMode ? 'Về trận thật' : 'Demo 5 ải'}
              onPress={() => {
                if (demoMode) {
                  setDemoMode(false);
                  resetRealOverlay(battle.stageIndex);
                } else {
                  startDemoStage(CHAPTER_1_STAGE_COUNT - 1);
                  setDemoMode(true);
                }
              }}
            />
          ) : null}
          {viewState.isDemo ? (
            <Button tone="secondary" label="↺ Reset" onPress={() => startDemoStage(demoStageIndex)} />
          ) : null}
        </View>
      </View>

      {viewState.isDemo ? (
        <View style={styles.stagePickerRow}>
          {[0, 1, 2, 3, 4].map((idx) => {
            const count = getChapter1CultistCount(idx);
            const label = idx === 4 ? 'Ải 5 (Boss 3 Phase)' : `Ải ${idx + 1} (${count} quái)`;
            return (
              <View key={idx} style={styles.stagePickerItem}>
                <Button
                  tone={viewState.stageIndex === idx ? 'primary' : 'secondary'}
                  label={label}
                  onPress={() => startDemoStage(idx)}
                  disabled={busy}
                />
              </View>
            );
          })}
        </View>
      ) : null}

      <View style={styles.combatStack}>
        <BossHud
          bossName={viewState.bossName}
          hp={viewState.bossHp}
          maxHp={viewState.bossMaxHp}
          phase={viewState.phase}
          hasBoss={viewState.hasBoss}
          isShielded={viewState.isShielded}
          counterUnlocked={viewState.counterUnlocked}
          cultistAlive={viewState.cultistAlive}
          cultistTotal={viewState.cultistTotal}
        />

        <BossArena
          hasBoss={viewState.hasBoss}
          cultistTotal={viewState.cultistTotal}
          cultistAlive={viewState.cultistAlive}
          cultistAnim={viewState.cultistAnim}
          heroAnim={viewState.heroAnim}
          phase={viewState.phase}
          isShielded={viewState.isShielded}
          bossAnim={viewState.bossAnim}
          activeVfx={viewState.activeVfx}
          dialogue={viewState.dialogue}
          floatingText={viewState.floatingText}
          floatingTone={viewState.floatingTone}
          shakeKey={shakeKey}
          flashKey={flashKey}
          playerLungeKey={playerLungeKey}
          enemyAdvancing={enemyAdvancing}
          playerName={playerDisplayName}
          playerHp={viewState.playerHp}
          playerMaxHp={viewState.playerMaxHp}
          playerMp={viewState.playerMp}
          playerMaxMp={viewState.playerMaxMp}
        />
      </View>

      {ongoing ? (
        <View style={isMobile ? styles.controlsStack : styles.controlsRow}>
          <Panel style={[styles.controlPanel, styles.loadoutPanel]}>
            <AppText variant="label" color={colors.gold}>
              Loadout & Kỹ năng
            </AppText>
            <View style={styles.skillPickRow}>
              {skillList.map((id) => (
                <View key={id} style={styles.skillPickItem}>
                  <Button
                    tone={id === activeSkillId ? 'primary' : 'secondary'}
                    label={t(`skills.${id}.name`, {
                      defaultValue: id === 'cleave' ? 'Chém Quét' : 'Đòn Nặng',
                    })}
                    onPress={() => setSelectedSkillId(id)}
                    disabled={busy}
                  />
                </View>
              ))}
            </View>
            <View style={styles.primaryActionsRow}>
              <View style={styles.actionFlex}>
                <Button
                  tone="secondary"
                  label={`${t('campaign.actions.attack')} (1-4)`}
                  onPress={() => act('attack')}
                  disabled={busy}
                />
              </View>
              <View style={styles.actionFlex}>
                <Button
                  label={`${t('campaign.actions.skill', { skill: skillLabel })} (1-7)`}
                  onPress={() => act('skill', activeSkillId ?? undefined)}
                  disabled={busy || !canSkill}
                />
              </View>
            </View>
            <Button tone="secondary" label={t('campaign.actions.run')} onPress={() => act('run')} disabled={busy} />
          </Panel>

          <Panel style={[styles.controlPanel, styles.specialPanel]}>
            <AppText variant="label" color={colors.goldBright}>
              Vật phẩm đặc biệt
            </AppText>
            <SpecialItemButton
              name={viewState.counterItem.name}
              description={
                !viewState.hasBoss
                  ? 'Chỉ mở ở Ải 5 khi Boss bật Khiên'
                  : viewState.counterUnlocked
                    ? viewState.counterItem.description
                    : 'Đánh Boss xuống 50% máu ở Phase 2 để mở khóa!'
              }
              charges={viewState.counterItem.charges}
              badgeText={
                !viewState.hasBoss
                  ? 'Ải 5'
                  : viewState.counterItem.charges > 0
                    ? `KHẮC CHẾ · x${viewState.counterItem.charges}`
                    : viewState.counterUnlocked
                      ? 'ĐÃ DÙNG'
                      : 'MỞ Ở 50% HP'
              }
              highlight={viewState.hasBoss && viewState.isShielded && viewState.counterItem.charges > 0}
              disabled={busy || !viewState.hasBoss}
              onPress={onUseCounterItem}
            />
          </Panel>
        </View>
      ) : (
        <Panel style={styles.panel}>
          <AppText variant="heading">
            {viewState.outcome === 'victory'
              ? t('campaign.result.victory')
              : viewState.outcome === 'defeat'
                ? t('campaign.result.defeat')
                : t('campaign.result.fled')}
          </AppText>
          {!viewState.isDemo && rewards ? (
            <View style={styles.rewards}>
              {rewards.experience > 0 ? (
                <AppText variant="caption">
                  {t('campaign.result.exp', { value: String(rewards.experience) })}
                </AppText>
              ) : null}
              {rewards.gold > 0 ? (
                <AppText variant="caption">
                  {t('campaign.result.gold', { value: String(rewards.gold) })}
                </AppText>
              ) : null}
              {rewards.goldLost > 0 ? (
                <AppText variant="caption">
                  {t('campaign.result.goldLost', { value: String(rewards.goldLost) })}
                </AppText>
              ) : null}
              {rewards.lootItemId ? (
                <AppText variant="caption">
                  {t('campaign.result.loot', {
                    item: t(`items.${rewards.lootItemId}.name`, {
                      defaultValue: rewards.lootItemId,
                    }),
                  })}
                </AppText>
              ) : null}
            </View>
          ) : null}
          <View style={styles.emptyActions}>
            {hasNextDemoStage && viewState.outcome === 'victory' ? (
              <Button
                label={
                  viewState.stageIndex + 1 === 4
                    ? 'Sang Ải 5 (Boss 3 Phase)'
                    : `Sang Ải ${viewState.stageIndex + 2} (${getChapter1CultistCount(viewState.stageIndex + 1)} quái)`
                }
                onPress={() => startDemoStage(viewState.stageIndex + 1)}
              />
            ) : null}
            {viewState.isDemo ? (
              <Button
                tone={hasNextDemoStage && viewState.outcome === 'victory' ? 'secondary' : 'primary'}
                label="Chơi lại ải này"
                onPress={() => startDemoStage(viewState.stageIndex)}
              />
            ) : null}
            <Button
              tone="secondary"
              label={t('campaign.backToRoad')}
              onPress={() => {
                if (!viewState.isDemo) {
                  useCampaignStore.getState().setBattle(null);
                }
                setDemoMode(false);
                router.replace('/campaign');
              }}
            />
          </View>
        </Panel>
      )}

      <Panel style={styles.logPanel}>
        <AppText variant="label" color={colors.parchmentDim}>
          Diễn biến trận đấu
        </AppText>
        <ScrollView style={styles.log}>
          {viewState.log.map((line, index) => (
            <AppText key={`${line}-${index}`} variant="caption" style={styles.logLine}>
              • {line}
            </AppText>
          ))}
        </ScrollView>
      </Panel>

      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  topHeaderWrap: {
    flex: 1,
    minWidth: 220,
  },
  toolbarButtons: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'center',
  },
  stagePickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  stagePickerItem: {
    flexGrow: 1,
    minWidth: 96,
  },
  emptyActions: {
    gap: spacing.sm,
  },
  combatStack: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  controlsStack: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
    alignItems: 'stretch',
  },
  controlPanel: {
    gap: spacing.sm,
    marginBottom: 0,
  },
  loadoutPanel: {
    flex: 3,
    minWidth: 0,
  },
  specialPanel: {
    flex: 2,
    minWidth: 0,
    justifyContent: 'space-between',
  },
  skillPickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  skillPickItem: {
    flexGrow: 1,
    minWidth: 120,
  },
  primaryActionsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionFlex: {
    flex: 1,
    minWidth: 0,
  },
  panel: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  logPanel: {
    gap: spacing.xs,
    marginBottom: spacing.md,
    maxHeight: 130,
  },
  log: {
    maxHeight: 96,
  },
  logLine: {
    marginBottom: 2,
  },
  rewards: {
    gap: spacing.xs,
    marginVertical: spacing.sm,
  },
});
