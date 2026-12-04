import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { Button, Panel, Screen } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { CAMPAIGN_SKILL_MP_COST } from '@/domain/rules';
import { availableCampaignStoryItems } from '@/domain/services/bossCombatService';
import type {
  CAMPAIGN_ACTION_REJECTIONS,
  CampaignAction,
  CampaignActionRequest,
} from '@/domain/types';
import type {
  BossAnimationKey,
  BossVfxKey,
  CultistAnimationKey,
  KnightAnimationKey,
} from '@/features/campaign/boss/bossAssets';
import { BossArena } from '@/features/campaign/boss/BossArena';
import { BossHud } from '@/features/campaign/boss/BossHud';
import {
  BOSS_PHASE_2_HP_RATIO,
  CHAPTER_1_COUNTER_ITEM,
  CHAPTER_1_STAGE_COUNT,
  computeAliveCultists,
  createDemoStageState,
  getChapter1CultistCount,
  isChapter1BossStage,
  mapStoryItemsForUi,
  storyItemMeta,
  type BossCombatViewState,
  type BossPhase,
} from '@/features/campaign/boss/bossStateAdapter';
import { SpecialItemButton } from '@/features/campaign/boss/SpecialItemButton';
import { submitCampaignAction } from '@/game/commands/performCampaignAction';
import { startCampaignBattle } from '@/game/commands/startCampaignBattle';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { useCampaignStore } from '@/stores/campaignStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useSkillStore } from '@/stores/skillStore';
import { colors, spacing } from '@/theme';

function mapRejectionMessage(
  reason: (typeof CAMPAIGN_ACTION_REJECTIONS)[number] | string,
  t: (key: string) => string,
): string {
  switch (reason) {
    case 'not_enough_mp':
      return t('campaign.errors.notEnoughMp');
    case 'skill_equip_invalid':
      return t('campaign.errors.noEquippedSkill');
    case 'battle_busy':
      return 'Đang xử lý lượt đánh trước, vui lòng đợi.';
    case 'story_item_not_owned':
      return 'Bạn chưa sở hữu vật phẩm cốt truyện này (cần vượt ải trước đó).';
    case 'story_item_already_used':
      return 'Vật phẩm này đã được dùng trong trận hiện tại.';
    case 'shield_inactive':
      return 'Boss hiện không còn Khiên để phá.';
    case 'enrage_inactive':
      return 'Boss chưa nổi Cuồng Nộ.';
    case 'campaign_stage_mismatch':
    case 'battle_stale':
      return 'Trạng thái ải đã thay đổi, hãy quay lại Câu chuyện để tải lại.';
    default:
      return t('campaign.errors.actionFailed');
  }
}

export function BattleScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ replayStage?: string; unlocked?: string }>();
  const { isMobile } = useLayoutMode();

  const battle = useCampaignStore((state) => state.battle);
  const summary = useCampaignStore((state) => state.summary);
  const lastRewards = useCampaignStore((state) => state.lastRewards);
  const actionInFlight = useCampaignStore((state) => state.actionInFlight);
  const character = usePlayerStore((state) => state.character);
  const equippedActiveIds = useSkillStore((state) => state.equippedActiveIds);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [demoStageIndex, setDemoStageIndex] = useState(0);
  const [highestUnlockedStage, setHighestUnlockedStage] = useState(0);
  const [demoState, setDemoState] = useState<BossCombatViewState>(() => createDemoStageState(0));
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(
    equippedActiveIds[0] ?? null,
  );
  const [enemyAdvancing, setEnemyAdvancing] = useState(false);
  const [activeCultistIndex, setActiveCultistIndex] = useState<number | null>(null);
  const [scrollCharges, setScrollCharges] = useState(0);
  const [stage4ScrollPicked, setStage4ScrollPicked] = useState(false);

  // Visual animation state driven by real battle.events in store mode
  const [localTransitioning, setLocalTransitioning] = useState(false);
  const [localComboCount, setLocalComboCount] = useState(0);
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
  const [playerStrikeHoldMs, setPlayerStrikeHoldMs] = useState(420);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const scrollChargesRef = useRef(scrollCharges);
  scrollChargesRef.current = scrollCharges;
  const handledReplayKeyRef = useRef<string | null>(null);
  const seenEventCountRef = useRef(0);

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
    (stageIndex: number, overrideScrolls?: number) => {
      clearTimers();
      setBusy(false);
      setEnemyAdvancing(false);
      setActiveCultistIndex(null);
      setStage4ScrollPicked(false);
      setError(null);
      setDemoStageIndex(stageIndex);
      setDemoState(createDemoStageState(stageIndex, overrideScrolls ?? scrollChargesRef.current));
      setShakeKey(0);
      setFlashKey(0);
      setPlayerLungeKey(0);
    },
    [clearTimers],
  );

  const resetRealOverlay = useCallback(
    (stageIndex: number, initialEventsCount: number, hasBoss: boolean, bossPhase: 1 | 2) => {
      clearTimers();
      seenEventCountRef.current = initialEventsCount;
      setBusy(false);
      setEnemyAdvancing(false);
      setActiveCultistIndex(null);
      setStage4ScrollPicked(false);
      setLocalTransitioning(false);
      setLocalComboCount(0);
      setLocalHeroAnim('idle');
      setLocalAnim(bossPhase === 2 ? 'phase2Idle' : 'phase1Idle');
      setLocalCultistAnim('idle');
      setLocalVfx(null);
      setLocalDialogue(
        hasBoss
          ? bossPhase === 2
            ? 'Ngọn lửa Hắc Hỏa sẽ thiêu rụi tất cả!'
            : 'Hộ Thuẫn Cổ đang bảo hộ ta. Hãy thử sức đi!'
          : stageIndex >= 0
            ? null
            : null,
      );
      setLocalFloating(null);
    },
    [clearTimers],
  );

  useEffect(() => {
    if (battle) {
      resetRealOverlay(
        battle.stageIndex,
        battle.events.length,
        Boolean(battle.boss),
        battle.boss?.phase ?? 1,
      );
    }
  }, [battle?.stageId, resetRealOverlay]);

  useEffect(() => {
    if (params.replayStage === undefined) {
      handledReplayKeyRef.current = null;
      return;
    }
    const replayKey = `${params.replayStage}:${params.unlocked ?? ''}`;
    if (handledReplayKeyRef.current === replayKey) {
      return;
    }
    const parsedStage = Number.parseInt(params.replayStage, 10);
    if (Number.isNaN(parsedStage) || parsedStage < 0 || parsedStage >= CHAPTER_1_STAGE_COUNT) {
      return;
    }
    handledReplayKeyRef.current = replayKey;
    const parsedUnlocked = params.unlocked ? Number.parseInt(params.unlocked, 10) : parsedStage;
    const unlockedCap = Number.isNaN(parsedUnlocked)
      ? parsedStage
      : Math.max(parsedStage, Math.min(CHAPTER_1_STAGE_COUNT - 1, parsedUnlocked));
    setHighestUnlockedStage((prev) => Math.max(prev, unlockedCap));
    startDemoStage(parsedStage);
    setDemoMode(true);
  }, [params.replayStage, params.unlocked, startDemoStage]);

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
            label="Bắt đầu Story Chương 1 (Từ Ải 1)"
            onPress={() => {
              setScrollCharges(0);
              setHighestUnlockedStage(0);
              startDemoStage(0, 0);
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

  const skillList: readonly string[] = equippedActiveIds;
  const activeSkillId =
    selectedSkillId && skillList.includes(selectedSkillId)
      ? selectedSkillId
      : (skillList[0] ?? null);
  const skillLabel = activeSkillId
    ? t(`skills.${activeSkillId}.name`, { defaultValue: activeSkillId })
    : t('campaign.actions.noSkill');

  const realStageIndex = battle?.stageIndex ?? 0;
  const realHasBoss = Boolean(battle?.boss);
  const realCultistTotal = realHasBoss ? 0 : getChapter1CultistCount(realStageIndex);
  const realCultistAlive = battle && !realHasBoss
    ? computeAliveCultists(realCultistTotal, battle.enemy.hp, battle.enemy.maxHp)
    : 0;
  const realBossState = battle?.boss ?? null;
  const availableItems = battle ? availableCampaignStoryItems(battle) : [];
  const availableItemIds = new Set(availableItems.map((entry) => entry.id));
  const realStoryItems = realBossState
    ? mapStoryItemsForUi(realBossState.items, availableItemIds)
    : [];
  const realPhase: BossPhase = localTransitioning
    ? 'transition_p2'
    : (realBossState?.phase ?? 1);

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
        phase: realPhase,
        isShielded: realBossState?.shieldActive ?? false,
        enrageState: realBossState?.enrage ?? 'inactive',
        counterUnlocked: realStoryItems.some((item) => item.charges > 0),
        heroAnim: localHeroAnim,
        bossAnim: localAnim,
        activeVfx: localVfx,
        dialogue: localDialogue,
        floatingText: localFloating,
        floatingTone: localFloatingTone,
        outcome: battle!.outcome,
        turn: battle!.turn,
        normalComboCount: localComboCount,
        counterItem: realStoryItems[0] ?? { ...CHAPTER_1_COUNTER_ITEM, charges: 0 },
        storyItems: realStoryItems,
        log: battle!.log.map((line) =>
          t(line, { enemy: t(battle!.enemy.nameKey), skill: skillLabel }),
        ),
      };

  const ongoing = viewState.outcome === 'ongoing';
  const inputLocked = busy || actionInFlight;
  const hasEquippedPowerSkill = equippedActiveIds.length > 0;
  const canSkill = hasEquippedPowerSkill && viewState.playerMp >= CAMPAIGN_SKILL_MP_COST;

  const triggerDemoCounterBreakClimax = () => {
    setBusy(true);
    setPlayerStrikeHoldMs(680);
    setPlayerLungeKey((k) => k + 1);
    setShakeKey((k) => k + 1);
    setFlashKey((k) => k + 1);
    setScrollCharges((prev) => Math.max(0, prev - 1));

    setDemoState((prev) => ({
      ...prev,
      isShielded: false,
      phase: 'transition_p3',
      heroAnim: 'walk',
      bossAnim: 'transition',
      activeVfx: 'fireSlash',
      bossHp: Math.max(1, prev.bossHp - 220),
      floatingText: '💥 VỠ KHIÊN! -220',
      floatingTone: 'break',
      dialogue: 'Không thể nào! Ngươi có Cuộn Sớ Phá Khiên Cổ?!',
      counterItem: {
        ...prev.counterItem,
        charges: Math.max(0, prev.counterItem.charges - 1),
      },
      turn: prev.turn + 1,
      log: [
        ...prev.log,
        'Bạn kích hoạt Cuộn Sớ Phá Khiên (tiêu hao 1 cuộn) — Hộ Thuẫn Cổ vỡ tan (-220 HP)!',
        'Vệ Thần Hắc Hỏa gầm thét, bùng cháy tiến vào Phase 3!',
      ],
    }));

    schedule(() => {
      setDemoState((prev) => ({ ...prev, heroAnim: 'heavySlash' }));
    }, 180);

    schedule(() => {
      setDemoState((prev) => ({
        ...prev,
        heroAnim: 'idle',
        phase: 3,
        bossAnim: 'phase2Idle',
        activeVfx: null,
        dialogue: 'Được lắm! Hãy nếm thử ngọn lửa Hắc Hỏa Phase 3!',
      }));
    }, 860);

    schedule(() => {
      setBusy(false);
    }, 1140);
  };

  const runDemoCultistSequence = (
    attackerIdx: number,
    totalAttackers: number,
    perCultistDmg: number,
    runningPlayerHp: number,
  ) => {
    setActiveCultistIndex(attackerIdx);
    setEnemyAdvancing(true);
    setDemoState((prev) => ({
      ...prev,
      heroAnim: 'idle',
      cultistAnim: 'walk',
    }));

    schedule(() => {
      const nextPlayerHp = Math.max(0, runningPlayerHp - perCultistDmg);
      const isLast = attackerIdx >= totalAttackers - 1 || nextPlayerHp <= 0;
      setShakeKey((k) => k + 1);
      setDemoState((prev) => ({
        ...prev,
        heroAnim: nextPlayerHp <= 0 ? 'death' : 'hurt',
        cultistAnim: 'slash',
        playerHp: nextPlayerHp,
        outcome: nextPlayerHp <= 0 ? 'defeat' : 'ongoing',
        turn: isLast ? prev.turn + 1 : prev.turn,
        floatingText:
          totalAttackers > 1
            ? `Tín Đồ #${attackerIdx + 1} -${perCultistDmg} HP`
            : `Tín Đồ -${perCultistDmg} HP`,
        floatingTone: 'enemy',
        log: [
          ...prev.log,
          `Tín Đồ #${attackerIdx + 1} lao lên chém gây ${perCultistDmg} sát thương!`,
        ],
      }));

      schedule(() => {
        setEnemyAdvancing(false);
        setDemoState((prev) => ({
          ...prev,
          heroAnim: nextPlayerHp <= 0 ? 'death' : 'idle',
          cultistAnim: 'walk',
        }));

        schedule(() => {
          setDemoState((prev) => ({
            ...prev,
            cultistAnim: 'idle',
          }));

          if (isLast) {
            setActiveCultistIndex(null);
            setBusy(false);
            return;
          }

          schedule(() => {
            runDemoCultistSequence(
              attackerIdx + 1,
              totalAttackers,
              perCultistDmg,
              nextPlayerHp,
            );
          }, 120);
        }, 260);
      }, 300);
    }, 260);
  };

  const runDemoEnemyStrike = (
    hasBoss: boolean,
    phaseAfterHit: BossPhase,
    dmgToPlayer: number,
    attackAnim: BossAnimationKey,
    vfxAfterHit: BossVfxKey | null,
    postDialogue: string | null,
    attackLabel?: string,
  ) => {
    const walkAnim: BossAnimationKey = phaseAfterHit === 3 ? 'phase2Walk' : 'phase1Walk';

    setEnemyAdvancing(true);
    setDemoState((prev) => ({
      ...prev,
      heroAnim: 'idle',
      cultistAnim: hasBoss ? 'idle' : 'walk',
      bossAnim: hasBoss ? walkAnim : prev.bossAnim,
    }));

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
          floatingText: attackLabel ? `${attackLabel} -${dmgToPlayer} HP` : `-${dmgToPlayer} HP`,
          floatingTone: 'enemy',
          dialogue: postDialogue ?? prev.dialogue,
          log: attackLabel
            ? [...prev.log, `${attackLabel} gây ${dmgToPlayer} sát thương lên bạn!`]
            : prev.log,
        };
      });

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
        }, 350);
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
    const isComboHeavyHit = action === 'attack' && demoState.normalComboCount >= 2;
    const isHeavyStrike = action === 'skill' || isComboHeavyHit;
    const knightStrikeAnim: KnightAnimationKey = isHeavyStrike ? 'heavySlash' : 'normalSlash';
    const holdMs = isHeavyStrike ? 680 : 420;
    const returnStartMs = 180 + holdMs;
    const returnDoneMs = returnStartMs + 240;
    setPlayerStrikeHoldMs(holdMs);
    setPlayerLungeKey((k) => k + 1);
    const nextNormalCombo =
      action === 'attack' ? (isComboHeavyHit ? 0 : demoState.normalComboCount + 1) : demoState.normalComboCount;

    if (!demoState.hasBoss) {
      const dmg = isHeavyStrike ? 140 : 85;
      const mpCost = action === 'skill' ? CAMPAIGN_SKILL_MP_COST : 0;
      const nextHp = Math.max(0, demoState.bossHp - dmg);
      const defeated = nextHp <= 0;
      const nextAlive = computeAliveCultists(demoState.cultistTotal, nextHp, demoState.bossMaxHp);
      const droppedCount = Math.max(0, demoState.cultistAlive - nextAlive);

      setDemoState((prev) => ({
        ...prev,
        playerMp: Math.max(0, prev.playerMp - mpCost),
        normalComboCount: nextNormalCombo,
        heroAnim: 'walk',
        cultistAnim: 'idle',
      }));

      schedule(() => {
        setDemoState((prev) => ({ ...prev, heroAnim: knightStrikeAnim }));
      }, 180);

      schedule(() => {
        if (isHeavyStrike) {
          setFlashKey((k) => k + 1);
        }
        setShakeKey((k) => k + 1);
        setDemoState((prev) => ({
          ...prev,
          bossHp: nextHp,
          cultistAlive: nextAlive,
          cultistAnim: droppedCount > 0 || defeated ? 'death' : 'idle',
          activeVfx: isHeavyStrike ? 'fireSlash' : null,
          floatingText: `-${dmg} HP`,
          floatingTone: 'crit',
          dialogue: defeated
            ? null
            : droppedCount > 0
              ? `Hạ gục ${droppedCount} Tín Đồ! Còn ${nextAlive} tên!`
              : null,
          outcome: defeated ? 'victory' : 'ongoing',
          log: [
            ...prev.log,
            `${isComboHeavyHit ? 'Đánh nặng (Combo 3)' : action === 'skill' ? skillLabel : 'Đánh thường'} gây ${dmg} sát thương (còn ${nextAlive}/${prev.cultistTotal} quái).`,
          ],
        }));
      }, 340);

      schedule(() => {
        setDemoState((prev) => ({
          ...prev,
          activeVfx: null,
          heroAnim: 'idle',
          cultistAnim: 'idle',
        }));
      }, returnStartMs);

      schedule(() => {
        const droppedAtStage4 = demoState.stageIndex === 3 && defeated;
        setDemoState((prev) => ({
          ...prev,
          activeVfx: null,
          heroAnim: 'idle',
          cultistAnim: 'idle',
          log: defeated
            ? [
                ...prev.log,
                droppedAtStage4
                  ? 'Thắng Ải 4! Quái rơi ra 📜 Cuộn Sớ Phá Khiên — Hãy nhặt trước khi sang Ải 5!'
                  : `Thắng Ải ${prev.stageIndex + 1}! Sẵn sàng tiến vào Ải tiếp theo.`,
              ]
            : prev.log,
        }));
        if (defeated) {
          setHighestUnlockedStage((prev) =>
            Math.max(prev, Math.min(CHAPTER_1_STAGE_COUNT - 1, demoState.stageIndex + 1)),
          );
          setBusy(false);
          return;
        }

        schedule(() => {
          const perCultistDmg = 13 + demoState.stageIndex * 2;
          runDemoCultistSequence(0, nextAlive, perCultistDmg, demoState.playerHp);
        }, 200);
      }, returnDoneMs);
      return;
    }

    const mpCost = action === 'skill' ? CAMPAIGN_SKILL_MP_COST : 0;
    const isPhase2Protected = demoState.phase === 2 && demoState.isShielded;
    const dmg = isPhase2Protected
      ? 10
      : demoState.phase === 3
        ? isHeavyStrike
          ? 270
          : 170
        : isHeavyStrike
          ? 200
          : 130;

    const rawNextHp = Math.max(0, demoState.bossHp - dmg);
    const phase2Threshold = Math.round(demoState.bossMaxHp * BOSS_PHASE_2_HP_RATIO);

    const enteringPhase2 = demoState.phase === 1 && rawNextHp <= phase2Threshold;
    const clampedBossHp = isPhase2Protected ? Math.max(1, rawNextHp) : rawNextHp;
    const bossDefeated = demoState.phase === 3 && clampedBossHp <= 0;

    setDemoState((prev) => ({
      ...prev,
      playerMp: Math.max(0, prev.playerMp - mpCost),
      normalComboCount: nextNormalCombo,
      heroAnim: 'walk',
      bossAnim: prev.phase === 3 ? 'phase2Idle' : 'phase1Idle',
    }));

    schedule(() => {
      setDemoState((prev) => ({ ...prev, heroAnim: knightStrikeAnim }));
    }, 180);

    schedule(() => {
      setShakeKey((k) => k + 1);
      if (isHeavyStrike || enteringPhase2) {
        setFlashKey((k) => k + 1);
      }

      setDemoState((prev) => {
        const nextLogs = [
          ...prev.log,
          isPhase2Protected
            ? `Khiên Cổ chặn sát thương (-${dmg} HP) — ${prev.counterItem.charges > 0 ? 'Hãy dùng Cuộn Sớ Phá Khiên!' : 'Cần Cuộn Sớ từ Ải 4 để phá khiên!'}`
            : `${isComboHeavyHit ? 'Đánh nặng (Combo 3)' : action === 'skill' ? skillLabel : 'Đánh thường'} gây ${dmg} sát thương lên Boss!`,
        ];
        if (enteringPhase2) {
          nextLogs.push(
            prev.counterItem.charges > 0
              ? 'Boss tụt dưới 72% máu — Tiến vào Phase 2 & BẬT KHIÊN! Dùng Cuộn Sớ Phá Khiên ngay!'
              : 'Boss tụt dưới 72% máu — Tiến vào Phase 2 & BẬT KHIÊN! (Cần Cuộn Sớ rơi từ quái Ải 4)',
          );
        }

        return {
          ...prev,
          bossHp: clampedBossHp,
          phase: enteringPhase2 ? 'transition_p2' : prev.phase,
          isShielded: enteringPhase2 ? true : prev.isShielded,
          bossAnim: enteringPhase2
            ? 'transition'
            : bossDefeated
              ? 'phase2MeteorLeap'
              : prev.phase === 3
                ? 'phase2Idle'
                : 'phase1Idle',
          activeVfx: enteringPhase2
            ? 'fireSlash'
            : bossDefeated
              ? 'meteorImpact'
              : isHeavyStrike
                ? 'fireSlash'
                : null,
          floatingText: enteringPhase2
            ? '🛡️ PHASE 2 · BẬT KHIÊN!'
            : isPhase2Protected
              ? `BỊ CHẶN! -${dmg}`
              : `-${dmg} HP`,
          floatingTone: isPhase2Protected ? 'blocked' : 'crit',
          dialogue: bossDefeated
            ? 'Á... Ngọn lửa của ta... đã tắt...'
            : enteringPhase2
              ? 'Đủ rồi! Hộ Thuẫn Cổ Đại — BẬT!'
              : prev.dialogue,
          outcome: bossDefeated ? 'victory' : 'ongoing',
          log: nextLogs,
        };
      });
    }, 340);

    schedule(() => {
      setDemoState((prev) => ({
        ...prev,
        heroAnim: 'idle',
        activeVfx: null,
      }));
    }, returnStartMs);

    schedule(() => {
      const settledPhase: BossPhase = enteringPhase2 ? 2 : demoState.phase;
      setDemoState((prev) => ({
        ...prev,
        heroAnim: 'idle',
        activeVfx: null,
        phase: settledPhase,
        isShielded: enteringPhase2 ? true : prev.isShielded,
        bossAnim: settledPhase === 3 ? 'phase2Idle' : 'phase1Idle',
        log: bossDefeated
          ? [...prev.log, 'CHIẾN THẮNG CHƯƠNG 1! Bạn đã hạ gục Vệ Thần Hắc Hỏa!']
          : prev.log,
      }));

      if (bossDefeated) {
        setBusy(false);
        return;
      }

      schedule(() => {
        const counterDmg = settledPhase === 3 ? 26 : settledPhase === 2 ? 20 : 14;
        const bossAttackAnim: BossAnimationKey =
          settledPhase === 3
            ? 'phase2FlameTripleSlash'
            : settledPhase === 2
              ? 'phase1ShieldSlam'
              : 'phase1HeavyCleave';
        const bossAttackVfx: BossVfxKey | null = settledPhase === 3 ? 'fireTrail' : null;

        runDemoEnemyStrike(true, settledPhase, counterDmg, bossAttackAnim, bossAttackVfx, null);
      }, enteringPhase2 ? 340 : 200);
    }, returnDoneMs);
  };

  /**
   * Real Store / Backend execution via PR #2 `submitCampaignAction` & `battle.events`.
   */
  const runRealBackendAction = async (request: CampaignActionRequest) => {
    if (!battle || inputLocked) {
      return;
    }
    setBusy(true);
    setError(null);

    const isRun = request.type === 'run';
    const isUseItem = request.type === 'use-item';
    const isRealComboHeavy = request.type === 'attack' && localComboCount >= 2;
    const isRealHeavy = isUseItem || request.type === 'skill' || isRealComboHeavy;
    const realHoldMs = isRealHeavy ? 680 : 420;
    const returnStartMs = 180 + realHoldMs;
    const returnDoneMs = returnStartMs + 240;

    if (!isRun) {
      if (request.type === 'attack') {
        setLocalComboCount(isRealComboHeavy ? 0 : localComboCount + 1);
      }
      setPlayerStrikeHoldMs(realHoldMs);
      setPlayerLungeKey((k) => k + 1);
      setLocalHeroAnim('walk');
      schedule(() => {
        setLocalHeroAnim(isRealHeavy ? 'heavySlash' : 'normalSlash');
      }, 180);
    } else {
      setLocalHeroAnim('walk');
    }

    const result = await submitCampaignAction(request);
    if (!result.accepted) {
      clearTimers();
      setLocalHeroAnim('idle');
      setBusy(false);
      setError(mapRejectionMessage(result.reason, t));
      return;
    }

    const next = result.battle;
    const newEvents = next.events.slice(seenEventCountRef.current);
    seenEventCountRef.current = next.events.length;

    const playerHit = newEvents.find((ev) => ev.type === 'player-hit');
    const enemyHit = newEvents.find((ev) => ev.type === 'enemy-hit');
    const phaseChanged = newEvents.find((ev) => ev.type === 'phase-changed');
    const shieldBroken = newEvents.find((ev) => ev.type === 'shield-broken');
    const enrageSuppressed = newEvents.find((ev) => ev.type === 'enrage-suppressed');
    const runFailed = newEvents.find((ev) => ev.type === 'run-failed');

    if (isRun && !runFailed) {
      setLocalHeroAnim('idle');
      setBusy(false);
      return;
    }

    // Impact moment at 340ms (or immediate on run-failed)
    const impactDelay = isRun ? 60 : 340;
    schedule(() => {
      if (isRealHeavy || phaseChanged || shieldBroken || enrageSuppressed) {
        setFlashKey((k) => k + 1);
      }
      setShakeKey((k) => k + 1);

      if (!realHasBoss) {
        const cultistDropped = next.enemy.hp < battle.enemy.hp && next.outcome === 'victory';
        setLocalCultistAnim(cultistDropped ? 'death' : 'idle');
        setLocalVfx(isRealHeavy ? 'fireSlash' : null);
        if (playerHit && playerHit.type === 'player-hit') {
          setLocalFloating(`-${playerHit.damage} HP`);
          setLocalFloatingTone('crit');
        } else if (runFailed) {
          setLocalFloating('Chạy không thành!');
          setLocalFloatingTone('enemy');
        }
      } else {
        setLocalVfx(isRealHeavy || shieldBroken || phaseChanged ? 'fireSlash' : null);

        if (shieldBroken && shieldBroken.cause === 'item') {
          setLocalFloating('💥 VỠ KHIÊN!');
          setLocalFloatingTone('break');
          setLocalDialogue('Không thể nào! Hộ Thuẫn Cổ đã vỡ tan rồi?!');
        } else if (enrageSuppressed) {
          setLocalFloating('🧊 KIỀM CHẾ CUỒNG NỘ!');
          setLocalFloatingTone('break');
          setLocalDialogue('Sức mạnh của ta... bị phong ấn sao?!');
        } else if (phaseChanged) {
          setLocalTransitioning(true);
          setLocalAnim('transition');
          setLocalFloating('🔥 BOSS CUỒNG NỘ!');
          setLocalFloatingTone('break');
          setLocalDialogue('Ngươi chọc giận ta rồi đấy! Hắc Hỏa Cuồng Nộ!');
        } else if (playerHit && playerHit.type === 'player-hit') {
          if (playerHit.shieldAbsorbed > 0) {
            setLocalFloating(`KHIÊN CẢN ${playerHit.shieldAbsorbed}! -${playerHit.damage} HP`);
            setLocalFloatingTone('blocked');
          } else {
            setLocalFloating(`-${playerHit.damage} HP`);
            setLocalFloatingTone('crit');
          }
        } else if (runFailed) {
          setLocalFloating('Chạy không thành!');
          setLocalFloatingTone('enemy');
        }
      }
    }, impactDelay);

    const effectiveReturnDoneMs = isRun ? 120 : returnDoneMs;
    if (!isRun) {
      schedule(() => {
        setLocalHeroAnim('idle');
        setLocalVfx(null);
      }, returnStartMs);
    }

    schedule(() => {
      setLocalHeroAnim('idle');
      setLocalVfx(null);
      setLocalTransitioning(false);
      const settledBossPhase = next.boss?.phase ?? 1;
      if (realHasBoss) {
        setLocalAnim(settledBossPhase === 2 ? 'phase2Idle' : 'phase1Idle');
      } else {
        setLocalCultistAnim('idle');
      }

      if (next.outcome === 'victory') {
        setBusy(false);
        return;
      }

      if (!enemyHit) {
        if (next.outcome === 'defeat') {
          setLocalHeroAnim('death');
        }
        setBusy(false);
        return;
      }

      // Enemy counter-attack turn after Knight settles at left corner
      schedule(() => {
        setEnemyAdvancing(true);
        if (!realHasBoss) {
          setActiveCultistIndex(0);
          setLocalCultistAnim('walk');
        } else {
          setLocalAnim(settledBossPhase === 2 ? 'phase2Walk' : 'phase1Walk');
        }

        schedule(() => {
          setShakeKey((k) => k + 1);
          setLocalHeroAnim(next.outcome === 'defeat' ? 'death' : 'hurt');
          if (enemyHit.type === 'enemy-hit') {
            setLocalFloating(`-${enemyHit.damage} HP`);
            setLocalFloatingTone('enemy');
          }
          if (!realHasBoss) {
            setLocalCultistAnim('slash');
          } else {
            const isPhase2 = settledBossPhase === 2;
            setLocalAnim(
              isPhase2
                ? 'phase2FlameTripleSlash'
                : next.boss?.shieldActive
                  ? 'phase1ShieldSlam'
                  : 'phase1HeavyCleave',
            );
            setLocalVfx(isPhase2 ? 'fireTrail' : null);
          }

          schedule(() => {
            setEnemyAdvancing(false);
            setLocalHeroAnim(next.outcome === 'defeat' ? 'death' : 'idle');
            setLocalAnim(settledBossPhase === 2 ? 'phase2Walk' : 'phase1Walk');
            setLocalCultistAnim(realHasBoss ? 'idle' : 'walk');
            setLocalVfx(null);

            schedule(() => {
              setActiveCultistIndex(null);
              setLocalAnim(settledBossPhase === 2 ? 'phase2Idle' : 'phase1Idle');
              setLocalCultistAnim('idle');
              setBusy(false);
            }, 320);
          }, 360);
        }, 300);
      }, phaseChanged ? 340 : 200);
    }, effectiveReturnDoneMs);
  };

  const act = (action: CampaignAction, skillId?: string) => {
    if (inputLocked) {
      return;
    }
    if (viewState.isDemo) {
      handleDemoAction(action);
      return;
    }
    const request: CampaignActionRequest =
      action === 'skill' ? { type: 'skill', skillId } : { type: action };
    void runRealBackendAction(request);
  };

  const onUseStoryItem = (itemId: string) => {
    if (inputLocked || !viewState.hasBoss || !ongoing) {
      return;
    }
    if (viewState.isDemo) {
      if (!viewState.isShielded || viewState.counterItem.charges <= 0) {
        return;
      }
      triggerDemoCounterBreakClimax();
      return;
    }
    void runRealBackendAction({ type: 'use-item', itemId });
  };

  const onPickupStage4Scroll = () => {
    if (stage4ScrollPicked) {
      return;
    }
    const nextCharges = scrollCharges + 1;
    setStage4ScrollPicked(true);
    setScrollCharges(nextCharges);
    if (viewState.isDemo) {
      setDemoState((prev) => ({
        ...prev,
        counterUnlocked: true,
        counterItem: { ...prev.counterItem, charges: nextCharges },
        log: [
          ...prev.log,
          `📜 Đã nhặt Cuộn Sớ Phá Khiên (Hiện có: ${nextCharges} — dùng 1 lần tại Ải 5)!`,
        ],
      }));
    }
  };

  const playerDisplayName = character?.name ?? t('campaign.combat.you');
  const hasNextDemoStage = viewState.isDemo && viewState.stageIndex < CHAPTER_1_STAGE_COUNT - 1;
  const showStage4Drop = viewState.isDemo && viewState.stageIndex === 3 && viewState.outcome === 'victory';
  const activeRewards = !viewState.isDemo ? (summary?.rewards ?? lastRewards) : null;
  const isSettlementPending = !viewState.isDemo && summary?.settlement === 'pending';
  const isSettlementUnconfirmed = !viewState.isDemo && summary?.settlement === 'unconfirmed';
  const earnedStoryItems = !viewState.isDemo ? (summary?.earnedStoryItemIds ?? []) : [];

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
              label={demoMode ? 'Về trận thật' : 'Chơi thử từ Ải 1'}
              onPress={() => {
                if (demoMode) {
                  setDemoMode(false);
                  resetRealOverlay(
                    battle.stageIndex,
                    battle.events.length,
                    Boolean(battle.boss),
                    battle.boss?.phase ?? 1,
                  );
                } else {
                  setScrollCharges(0);
                  setHighestUnlockedStage(0);
                  startDemoStage(0, 0);
                  setDemoMode(true);
                }
              }}
              disabled={inputLocked}
            />
          ) : null}
          {viewState.isDemo ? (
            <Button
              tone="secondary"
              label="↺ Reset ải"
              onPress={() => startDemoStage(demoStageIndex)}
              disabled={inputLocked}
            />
          ) : null}
        </View>
      </View>

      {viewState.isDemo ? (
        <View style={styles.stagePickerRow}>
          {[0, 1, 2, 3, 4].map((idx) => {
            const unlocked = idx <= highestUnlockedStage;
            const cleared = idx < highestUnlockedStage;
            const count = getChapter1CultistCount(idx);
            const baseLabel = idx === 4 ? 'Ải 5 (Boss)' : `Ải ${idx + 1} (${count})`;
            const label = !unlocked
              ? `🔒 Ải ${idx + 1}`
              : cleared
                ? `✓ ${baseLabel}`
                : baseLabel;
            return (
              <View key={idx} style={styles.stagePickerItem}>
                <Button
                  tone={viewState.stageIndex === idx ? 'primary' : 'secondary'}
                  label={label}
                  onPress={() => startDemoStage(idx)}
                  disabled={inputLocked || !unlocked}
                />
              </View>
            );
          })}
        </View>
      ) : battle && battle.chapterIndex === 1 && battle.stageIndex > 0 ? (
        <View style={styles.stagePickerRow}>
          {Array.from({ length: battle.stageIndex }, (_, idx) => (
            <View key={idx} style={styles.stagePickerItem}>
              <Button
                tone="secondary"
                label={`↺ Chơi lại Ải ${idx + 1}`}
                onPress={() => {
                  setHighestUnlockedStage((prev) => Math.max(prev, battle.stageIndex));
                  startDemoStage(idx);
                  setDemoMode(true);
                }}
                disabled={inputLocked}
              />
            </View>
          ))}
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
          enrageState={viewState.enrageState}
          counterUnlocked={viewState.counterUnlocked}
          cultistAlive={viewState.cultistAlive}
          cultistTotal={viewState.cultistTotal}
          isDemo={viewState.isDemo}
        />

        <BossArena
          hasBoss={viewState.hasBoss}
          cultistTotal={viewState.cultistTotal}
          cultistAlive={viewState.cultistAlive}
          cultistAnim={viewState.cultistAnim}
          heroAnim={viewState.heroAnim}
          phase={viewState.phase}
          isDarkMap={
            viewState.isDemo
              ? viewState.phase === 3 || viewState.phase === 'transition_p3'
              : viewState.phase === 2 || viewState.phase === 'transition_p2'
          }
          isShielded={viewState.isShielded}
          bossAnim={viewState.bossAnim}
          activeVfx={viewState.activeVfx}
          dialogue={viewState.dialogue}
          floatingText={viewState.floatingText}
          floatingTone={viewState.floatingTone}
          shakeKey={shakeKey}
          flashKey={flashKey}
          playerLungeKey={playerLungeKey}
          playerStrikeHoldMs={playerStrikeHoldMs}
          enemyAdvancing={enemyAdvancing}
          activeCultistIndex={activeCultistIndex}
          droppedScrollVisible={showStage4Drop && !stage4ScrollPicked}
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
            {skillList.length > 0 ? (
              <View style={styles.skillPickRow}>
                {skillList.map((id) => (
                  <View key={id} style={styles.skillPickItem}>
                    <Button
                      tone={id === activeSkillId ? 'primary' : 'secondary'}
                      label={t(`skills.${id}.name`, { defaultValue: id })}
                      onPress={() => setSelectedSkillId(id)}
                      disabled={inputLocked}
                    />
                  </View>
                ))}
              </View>
            ) : (
              <AppText variant="caption" color={colors.parchmentDim}>
                🔒 Chưa có Kỹ năng chủ động — Mở khóa và trang bị kỹ năng ở mục Nhân vật để sử dụng.
              </AppText>
            )}
            <View style={styles.primaryActionsRow}>
              <View style={styles.actionFlex}>
                <Button
                  tone={viewState.normalComboCount >= 2 ? 'primary' : 'secondary'}
                  label={
                    viewState.normalComboCount >= 2
                      ? '🔥 Đòn 3 · Đánh Nặng'
                      : `${t('campaign.actions.attack')} (${viewState.normalComboCount}/2)`
                  }
                  onPress={() => act('attack')}
                  disabled={inputLocked}
                />
              </View>
              <View style={styles.actionFlex}>
                <Button
                  tone={hasEquippedPowerSkill ? 'primary' : 'secondary'}
                  label={
                    hasEquippedPowerSkill
                      ? `⚡ ${skillLabel} (-${CAMPAIGN_SKILL_MP_COST} MP)`
                      : '🔒 Chưa có Kỹ năng'
                  }
                  onPress={() => act('skill', activeSkillId ?? undefined)}
                  disabled={inputLocked || !canSkill}
                />
              </View>
            </View>
            <Button
              tone="secondary"
              label={t('campaign.actions.run')}
              onPress={() => act('run')}
              disabled={inputLocked}
            />
          </Panel>

          <Panel style={[styles.controlPanel, styles.specialPanel]}>
            <AppText variant="label" color={colors.goldBright}>
              Vật phẩm đặc biệt
            </AppText>

            {!viewState.isDemo && viewState.storyItems.length > 0 ? (
              <View style={styles.itemList}>
                {viewState.storyItems.map((item) => {
                  const canTrigger = Boolean(item.available) && !inputLocked;
                  const badge = item.used
                    ? 'ĐÃ DÙNG'
                    : !item.owned
                      ? `CHƯA CÓ (ẢI ${(item.sourceStageIndex ?? 0) + 1})`
                      : item.available
                        ? 'DÙNG NGAY · x1'
                        : 'CHỜ ĐIỀU KIỆN';
                  return (
                    <SpecialItemButton
                      key={item.id}
                      name={item.name}
                      description={item.description}
                      icon={item.icon}
                      charges={item.charges}
                      badgeText={badge}
                      highlight={Boolean(item.available)}
                      disabled={!canTrigger}
                      onPress={() => onUseStoryItem(item.id)}
                    />
                  );
                })}
              </View>
            ) : (
              <>
                <SpecialItemButton
                  name={viewState.counterItem.name}
                  description={
                    !viewState.hasBoss
                      ? `Đang giữ: ${scrollCharges} cuộn · Hạ hết quái Ải 4 để nhặt thêm Cuộn Sớ phá khiên Ải 5`
                      : viewState.counterItem.charges > 0
                        ? viewState.isShielded
                          ? 'Bấm ngay để phá vỡ Khiên Boss (tiêu hao 1 cuộn)!'
                          : 'Đợi Boss bật Khiên ở Phase 2 rồi sử dụng (dùng 1 lần)'
                        : 'Chưa có Cuộn Sớ — Hạ quái Ải 4 để nhặt (dùng 1 lần)'
                  }
                  charges={viewState.counterItem.charges}
                  badgeText={
                    !viewState.hasBoss
                      ? `ĐANG CÓ · x${scrollCharges}`
                      : viewState.counterItem.charges > 0
                        ? `PHÁ KHIÊN · x${viewState.counterItem.charges}`
                        : viewState.counterUnlocked
                          ? 'ĐÃ DÙNG'
                          : 'CHƯA CÓ (ẢI 4)'
                  }
                  highlight={
                    viewState.hasBoss &&
                    viewState.isShielded &&
                    viewState.counterItem.charges > 0
                  }
                  disabled={
                    inputLocked ||
                    !viewState.hasBoss ||
                    !viewState.isShielded ||
                    viewState.counterItem.charges <= 0
                  }
                  onPress={() => onUseStoryItem(viewState.counterItem.id)}
                />
                {viewState.isDemo &&
                viewState.hasBoss &&
                viewState.isShielded &&
                viewState.counterItem.charges === 0 ? (
                  <Button
                    tone="secondary"
                    label="↩ Quay lại Ải 4 săn Cuộn Sớ"
                    onPress={() => startDemoStage(3)}
                    disabled={inputLocked}
                  />
                ) : null}
              </>
            )}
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

          {isSettlementPending ? (
            <AppText variant="caption" color={colors.gold}>
              Đang lưu kết quả trận đấu lên hệ thống...
            </AppText>
          ) : isSettlementUnconfirmed ? (
            <AppText variant="caption" color={colors.danger}>
              ⚠️ Chưa xác nhận được trạng thái lưu — vui lòng không đánh lại ngay trước khi kiểm tra lại tiến độ.
            </AppText>
          ) : null}

          {!viewState.isDemo && !isSettlementPending && !isSettlementUnconfirmed && activeRewards ? (
            <View style={styles.rewards}>
              {activeRewards.experience > 0 ? (
                <AppText variant="caption">
                  {t('campaign.result.exp', { value: String(activeRewards.experience) })}
                </AppText>
              ) : null}
              {activeRewards.gold > 0 ? (
                <AppText variant="caption">
                  {t('campaign.result.gold', { value: String(activeRewards.gold) })}
                </AppText>
              ) : null}
              {activeRewards.goldLost > 0 ? (
                <AppText variant="caption">
                  {t('campaign.result.goldLost', { value: String(activeRewards.goldLost) })}
                </AppText>
              ) : null}
              {activeRewards.lootItemId ? (
                <AppText variant="caption">
                  {t('campaign.result.loot', {
                    item: t(`items.${activeRewards.lootItemId}.name`, {
                      defaultValue: activeRewards.lootItemId,
                    }),
                  })}
                </AppText>
              ) : null}
              {earnedStoryItems.map((itemId) => {
                const meta = storyItemMeta(itemId, itemId === 'ch1-shield-counter' ? 'break-shield' : 'suppress-enrage');
                return (
                  <AppText key={itemId} variant="caption" color={colors.goldBright}>
                    🎁 Nhận vật phẩm cốt truyện: {meta.name}
                  </AppText>
                );
              })}
            </View>
          ) : null}

          <View style={styles.emptyActions}>
            {showStage4Drop ? (
              <Button
                tone={stage4ScrollPicked ? 'secondary' : 'primary'}
                label={
                  stage4ScrollPicked
                    ? `✅ Đã nhặt Cuộn Sớ Phá Khiên (Đang có x${scrollCharges})`
                    : '📜 Nhặt Cuộn Sớ Phá Khiên (+1)'
                }
                onPress={onPickupStage4Scroll}
                disabled={stage4ScrollPicked}
              />
            ) : null}
            {hasNextDemoStage && viewState.outcome === 'victory' ? (
              <Button
                tone={showStage4Drop && !stage4ScrollPicked ? 'secondary' : 'primary'}
                label={
                  viewState.stageIndex + 1 === 4
                    ? 'Sang Ải 5 (Boss 3 Phase)'
                    : `Sang Ải ${viewState.stageIndex + 2} (${getChapter1CultistCount(viewState.stageIndex + 1)} quái)`
                }
                onPress={() => startDemoStage(viewState.stageIndex + 1)}
              />
            ) : null}
            {!viewState.isDemo &&
            viewState.outcome === 'victory' &&
            !isSettlementPending &&
            !isSettlementUnconfirmed &&
            battle &&
            battle.stageIndex < CHAPTER_1_STAGE_COUNT - 1 ? (
              <Button
                label={inputLocked ? t('campaign.opening') : t('campaign.fightNext')}
                onPress={async () => {
                  setBusy(true);
                  setError(null);
                  try {
                    await startCampaignBattle();
                  } catch {
                    setError(t('campaign.errors.unavailable'));
                  } finally {
                    setBusy(false);
                  }
                }}
                disabled={inputLocked}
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
  itemList: {
    gap: spacing.sm,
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
