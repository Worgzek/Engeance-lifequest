import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { Button, Panel, Screen } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { CHAPTER_ONE_BOSS_STAGE } from '@/domain/catalog/campaign';
import { DomainError } from '@/domain/errors';
import { CAMPAIGN_SKILL_MP_COST } from '@/domain/rules';
import {
  availableCampaignStoryItems,
  getCampaignBossPreparation,
} from '@/domain/services/bossCombatService';
import { resolveCampaignAction } from '@/domain/services/combatService';
import { adventureBonus } from '@/domain/services/skillService';
import type {
  CAMPAIGN_ACTION_REJECTIONS,
  CampaignAction,
  CampaignActionRequest,
  CampaignBattleState,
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
  CHAPTER_1_STAGE_COUNT,
  computeAliveCultists,
  createDemoBattleState,
  getChapter1CultistCount,
  getStageStoryItemDrop,
  mapStoryItemsForUi,
  ownedIdsFromUnlockedStages,
  storyItemMeta,
  type BossCombatViewState,
  type BossPhase,
  type DroppedLootView,
  type SpecialCounterItem,
} from '@/features/campaign/boss/bossStateAdapter';
import { SpecialItemButton } from '@/features/campaign/boss/SpecialItemButton';
import { submitCampaignAction } from '@/game/commands/performCampaignAction';
import { startCampaignBattle } from '@/game/commands/startCampaignBattle';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { useCampaignStore } from '@/stores/campaignStore';
import { useInventoryStore } from '@/stores/inventoryStore';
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
  const progress = useCampaignStore((state) => state.progress);
  const summary = useCampaignStore((state) => state.summary);
  const lastRewards = useCampaignStore((state) => state.lastRewards);
  const actionInFlight = useCampaignStore((state) => state.actionInFlight);
  const character = usePlayerStore((state) => state.character);
  const inventory = useInventoryStore((state) => state.inventory);
  const items = useInventoryStore((state) => state.items);
  const skills = useSkillStore((state) => state.skills);
  const equippedActiveIds = useSkillStore((state) => state.equippedActiveIds);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [demoStageIndex, setDemoStageIndex] = useState(0);
  const [highestUnlockedStage, setHighestUnlockedStage] = useState(0);
  const [demoOwnedItemIds, setDemoOwnedItemIds] = useState<string[]>([]);
  const [pickedDemoStageItem, setPickedDemoStageItem] = useState(false);
  const [demoBattle, setDemoBattle] = useState<CampaignBattleState | null>(null);

  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(
    equippedActiveIds[0] ?? null,
  );
  const [enemyAdvancing, setEnemyAdvancing] = useState(false);
  const [activeCultistIndex, setActiveCultistIndex] = useState<number | null>(null);
  const [visualCultistAlive, setVisualCultistAlive] = useState<number | null>(null);
  const [dyingCultistIndices, setDyingCultistIndices] = useState<number[]>([]);
  const [bossDefeatedVisual, setBossDefeatedVisual] = useState(false);
  const [deferResultOverlay, setDeferResultOverlay] = useState(false);

  // Unified visual overlay state driven by CampaignBattleState.events (for both real & demo modes)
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
  const demoOwnedRef = useRef(demoOwnedItemIds);
  demoOwnedRef.current = demoOwnedItemIds;
  const handledReplayKeyRef = useRef<string | null>(null);
  const seenEventCountRef = useRef(0);
  const lastRealStageRef = useRef<string | null>(null);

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

  const resetOverlay = useCallback(
    (initialEventsCount: number, hasBoss: boolean, isBossEnraged: boolean) => {
      clearTimers();
      seenEventCountRef.current = initialEventsCount;
      setBusy(false);
      setEnemyAdvancing(false);
      setActiveCultistIndex(null);
      setVisualCultistAlive(null);
      setDyingCultistIndices([]);
      setBossDefeatedVisual(false);
      setDeferResultOverlay(false);
      setLocalTransitioning(false);
      setLocalComboCount(0);
      setLocalHeroAnim('idle');
      setLocalAnim(isBossEnraged ? 'phase2Idle' : 'phase1Idle');
      setLocalCultistAnim('idle');
      setLocalVfx(null);
      setLocalDialogue(
        hasBoss
          ? isBossEnraged
            ? 'Ngọn lửa Hắc Hỏa sẽ thiêu rụi tất cả!'
            : 'Hộ Thuẫn Cổ đang bảo hộ ta. Hãy thử sức đi!'
          : null,
      );
      setLocalFloating(null);
      setShakeKey(0);
      setFlashKey(0);
      setPlayerLungeKey(0);
    },
    [clearTimers],
  );

  const startDemoStage = useCallback(
    (stageIndex: number, overrideOwnedIds?: readonly string[]) => {
      const ownedIds = overrideOwnedIds ?? demoOwnedRef.current;
      const nextDemo = createDemoBattleState({
        stageIndex,
        ownedItemIds: ownedIds,
        character,
        inventory,
        items,
        skills,
      });
      setPickedDemoStageItem(false);
      setError(null);
      setDemoStageIndex(stageIndex);
      setDemoBattle(nextDemo);
      resetOverlay(
        nextDemo.events.length,
        Boolean(nextDemo.boss),
        nextDemo.boss?.phase === 2 && nextDemo.boss?.enrage === 'active',
      );
    },
    [character, inventory, items, resetOverlay, skills],
  );

  useEffect(() => {
    if (!battle || demoMode) {
      return;
    }
    const isNewAttempt =
      battle.stageId !== lastRealStageRef.current ||
      battle.events.length < seenEventCountRef.current;
    if (isNewAttempt) {
      lastRealStageRef.current = battle.stageId;
      resetOverlay(
        battle.events.length,
        Boolean(battle.boss),
        battle.boss?.phase === 2 && battle.boss?.enrage === 'active',
      );
    }
  }, [battle, demoMode, resetOverlay]);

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
      : Math.max(parsedStage, Math.min(CHAPTER_1_STAGE_COUNT, parsedUnlocked));
    const replayOwned = ownedIdsFromUnlockedStages(unlockedCap);
    setHighestUnlockedStage((prev) =>
      Math.max(prev, Math.min(CHAPTER_1_STAGE_COUNT - 1, unlockedCap)),
    );
    setDemoOwnedItemIds((prev) => Array.from(new Set([...prev, ...replayOwned])));
    startDemoStage(parsedStage, Array.from(new Set([...demoOwnedRef.current, ...replayOwned])));
    setDemoMode(true);
  }, [params.replayStage, params.unlocked, startDemoStage]);

  const activeModeDemo = demoMode || !battle;
  const activeBattle = activeModeDemo ? demoBattle : battle;

  if (!activeBattle) {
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
              setDemoOwnedItemIds([]);
              setHighestUnlockedStage(0);
              startDemoStage(0, []);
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

  const demoFallbackSkills = activeModeDemo && equippedActiveIds.length === 0 ? ['power_strike'] : [];
  const skillList: readonly string[] =
    equippedActiveIds.length > 0 ? equippedActiveIds : demoFallbackSkills;
  const activeSkillId =
    selectedSkillId && skillList.includes(selectedSkillId)
      ? selectedSkillId
      : (skillList[0] ?? null);
  const skillLabel = activeSkillId
    ? t(`skills.${activeSkillId}.name`, { defaultValue: activeSkillId })
    : t('campaign.actions.noSkill');

  const stageIndex = activeBattle.stageIndex;
  const hasBoss = Boolean(activeBattle.boss);
  const cultistTotal = hasBoss ? 0 : getChapter1CultistCount(stageIndex);
  const rawCultistAlive = !hasBoss
    ? computeAliveCultists(cultistTotal, activeBattle.enemy.hp, activeBattle.enemy.maxHp)
    : 0;
  const cultistAlive = !hasBoss ? (visualCultistAlive ?? rawCultistAlive) : 0;
  const bossState = activeBattle.boss;
  const availableItems = availableCampaignStoryItems(activeBattle);
  const availableItemIds = new Set(availableItems.map((entry) => entry.id));

  // On Boss stage (stage 5), storyItems come directly from `boss.items`.
  // On stages 1..4, display the Chapter 1 counter items with their current ownership status.
  const storyItems: readonly SpecialCounterItem[] = bossState
    ? mapStoryItemsForUi(bossState.items, availableItemIds)
    : (CHAPTER_ONE_BOSS_STAGE.boss?.storyItems ?? []).map((item) => {
        const meta = storyItemMeta(item.id, item.effect);
        const owned = activeModeDemo
          ? demoOwnedItemIds.includes(item.id)
          : getCampaignBossPreparation(
              progress ?? {
                playerId: activeBattle.playerId,
                chapterIndex: 1,
                stagesCleared: activeBattle.stageIndex,
                updatedAt: '',
              },
            ).items.some((entry) => entry.id === item.id && entry.owned);
        return {
          id: item.id,
          name: meta.name,
          description: meta.description,
          icon: meta.icon,
          charges: owned ? 1 : 0,
          available: false,
          owned,
          used: false,
          sourceStageIndex: item.sourceStageIndex,
        };
      });

  const phase: BossPhase = localTransitioning ? 'transition_p2' : (bossState?.phase ?? 1);
  const enemyDisplayName = hasBoss
    ? 'Vệ Thần Hắc Hỏa'
    : t(activeBattle.enemy.nameKey, { defaultValue: activeBattle.enemy.nameKey });

  const viewState: BossCombatViewState = {
    isDemo: activeModeDemo,
    stageIndex,
    hasBoss,
    cultistTotal,
    cultistAlive,
    cultistAnim: localCultistAnim,
    bossName: enemyDisplayName,
    bossHp: activeBattle.enemy.hp,
    bossMaxHp: activeBattle.enemy.maxHp,
    playerHp: activeBattle.player.hp,
    playerMaxHp: activeBattle.player.maxHp,
    playerMp: activeBattle.player.mp,
    playerMaxMp: activeBattle.player.maxMp,
    phase,
    isShielded: bossState?.shieldActive ?? false,
    enrageState: bossState?.enrage ?? 'inactive',
    heroAnim: localHeroAnim,
    bossAnim: localAnim,
    activeVfx: localVfx,
    dialogue: localDialogue,
    floatingText: localFloating,
    floatingTone: localFloatingTone,
    outcome: activeBattle.outcome,
    turn: activeBattle.turn,
    normalComboCount: localComboCount,
    storyItems,
    log: activeBattle.log.map((line) =>
      t(line, { enemy: enemyDisplayName, skill: skillLabel }),
    ),
  };

  const ongoing = viewState.outcome === 'ongoing';
  const inputLocked = busy || (!activeModeDemo && actionInFlight);
  const hasEquippedPowerSkill = skillList.length > 0;
  const canSkill = hasEquippedPowerSkill && viewState.playerMp >= CAMPAIGN_SKILL_MP_COST;

  /**
   * Shared animation runner driven by backend `CampaignBattleState.events`
   * so Demo/Replay mode and Real Backend mode share identical combat pacing and VFX.
   */
  const playResolvedTurnAnimation = (
    prevBattle: CampaignBattleState,
    nextBattle: CampaignBattleState,
    request: CampaignActionRequest,
    strikeHoldMs: number,
  ) => {
    const isRun = request.type === 'run';
    const isUseItem = request.type === 'use-item';
    const isRealHeavy = isUseItem || request.type === 'skill' || (request.type === 'attack' && localComboCount >= 2);
    const returnStartMs = 260 + strikeHoldMs;
    const returnDoneMs = returnStartMs + 240;

    const newEvents = nextBattle.events.slice(seenEventCountRef.current);
    seenEventCountRef.current = nextBattle.events.length;

    const playerHit = newEvents.find((ev) => ev.type === 'player-hit');
    const enemyHit = newEvents.find((ev) => ev.type === 'enemy-hit');
    const phaseChanged = newEvents.find((ev) => ev.type === 'phase-changed');
    const shieldBroken = newEvents.find((ev) => ev.type === 'shield-broken');
    const enrageSuppressed = newEvents.find((ev) => ev.type === 'enrage-suppressed');
    const runFailed = newEvents.find((ev) => ev.type === 'run-failed');

    if (isRun && !runFailed) {
      setDyingCultistIndices([]);
      setVisualCultistAlive(null);
      setDeferResultOverlay(false);
      setLocalHeroAnim('idle');
      setBusy(false);
      return;
    }

    const prevHasBoss = Boolean(prevBattle.boss);
    const stageTotal = prevHasBoss ? 0 : getChapter1CultistCount(prevBattle.stageIndex);
    const prevAlive = prevHasBoss
      ? 0
      : computeAliveCultists(stageTotal, prevBattle.enemy.hp, prevBattle.enemy.maxHp);
    const nextAlive = prevHasBoss
      ? 0
      : computeAliveCultists(stageTotal, nextBattle.enemy.hp, nextBattle.enemy.maxHp);
    const killedIndices =
      !prevHasBoss && nextAlive < prevAlive
        ? Array.from({ length: prevAlive - nextAlive }, (_, idx) => nextAlive + idx)
        : [];
    const bossKilled = prevHasBoss && nextBattle.outcome === 'victory';
    const hasMonsterDeath = killedIndices.length > 0 || bossKilled;

    const impactDelay = isRun ? 60 : 400;
    schedule(() => {
      if (isRealHeavy || phaseChanged || shieldBroken || enrageSuppressed) {
        setFlashKey((k) => k + 1);
      }
      setShakeKey((k) => k + 1);

      if (!prevHasBoss) {
        setLocalCultistAnim('idle');
        setLocalVfx(isRealHeavy ? 'fireSlash' : null);
        if (playerHit && playerHit.type === 'player-hit') {
          setLocalFloating(`-${playerHit.damage} HP`);
          setLocalFloatingTone('crit');
        } else if (runFailed) {
          setLocalFloating('Chạy không thành!');
          setLocalFloatingTone('enemy');
        }
      } else {
        setLocalVfx(
          bossKilled
            ? 'meteorImpact'
            : isRealHeavy || shieldBroken || phaseChanged
              ? 'fireSlash'
              : null,
        );

        if (shieldBroken && shieldBroken.cause === 'item') {
          setLocalFloating('💥 VỠ KHIÊN!');
          setLocalFloatingTone('break');
          setLocalDialogue('Không thể nào! Ngươi có Cuộn Sớ Phá Khiên Cổ?!');
        } else if (enrageSuppressed) {
          setLocalAnim('phase1Idle');
          setLocalFloating('🧊 ÁP CHẾ CUỒNG NỘ!');
          setLocalFloatingTone('break');
          setLocalDialogue('Sức mạnh Hắc Hỏa của ta... bị dập tắt rồi sao?!');
        } else if (phaseChanged) {
          setLocalTransitioning(true);
          setLocalAnim('transition');
          setLocalFloating('🔥 PHASE 2 · CUỒNG NỘ!');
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
        setLocalHeroAnim('walk');
        setLocalVfx(null);
        // Play monster death animation & gradual fade-out AFTER character finishes attack animation
        if (killedIndices.length > 0) {
          setDyingCultistIndices(killedIndices);
        }
        if (bossKilled) {
          setBossDefeatedVisual(true);
        }
      }, returnStartMs);
    }

    const settleMs = Math.max(
      effectiveReturnDoneMs,
      hasMonsterDeath ? returnStartMs + 1040 : effectiveReturnDoneMs,
    );

    schedule(() => {
      setLocalHeroAnim('idle');
      setLocalVfx(null);
      setLocalTransitioning(false);
      setDyingCultistIndices([]);
      setVisualCultistAlive(prevHasBoss ? null : nextAlive);
      setDeferResultOverlay(false);

      const isBossVisualEnraged =
        nextBattle.boss?.phase === 2 && nextBattle.boss?.enrage === 'active';
      if (prevHasBoss) {
        setLocalAnim(isBossVisualEnraged ? 'phase2Idle' : 'phase1Idle');
      } else {
        setLocalCultistAnim('idle');
      }

      if (nextBattle.outcome === 'victory') {
        if (activeModeDemo) {
          setHighestUnlockedStage((prev) =>
            Math.max(prev, Math.min(CHAPTER_1_STAGE_COUNT - 1, nextBattle.stageIndex + 1)),
          );
        }
        setBusy(false);
        return;
      }

      if (!enemyHit) {
        if (nextBattle.outcome === 'defeat') {
          setLocalHeroAnim('death');
        }
        setBusy(false);
        return;
      }

      schedule(() => {
        setEnemyAdvancing(true);
        if (!prevHasBoss) {
          setActiveCultistIndex(0);
          setLocalCultistAnim('walk');
        } else {
          setLocalAnim(isBossVisualEnraged ? 'phase2Walk' : 'phase1Walk');
        }

        schedule(() => {
          setShakeKey((k) => k + 1);
          setLocalHeroAnim(nextBattle.outcome === 'defeat' ? 'death' : 'hurt');
          if (enemyHit.type === 'enemy-hit') {
            setLocalFloating(`-${enemyHit.damage} HP`);
            setLocalFloatingTone('enemy');
          }
          if (!prevHasBoss) {
            setLocalCultistAnim('slash');
          } else {
            setLocalAnim(
              isBossVisualEnraged
                ? 'phase2FlameTripleSlash'
                : nextBattle.boss?.shieldActive
                  ? 'phase1ShieldSlam'
                  : 'phase1HeavyCleave',
            );
            setLocalVfx(isBossVisualEnraged ? 'fireTrail' : null);
          }

          schedule(() => {
            setEnemyAdvancing(false);
            setLocalHeroAnim(nextBattle.outcome === 'defeat' ? 'death' : 'idle');
            setLocalAnim(isBossVisualEnraged ? 'phase2Walk' : 'phase1Walk');
            setLocalCultistAnim(prevHasBoss ? 'idle' : 'walk');
            setLocalVfx(null);

            schedule(() => {
              setActiveCultistIndex(null);
              setLocalAnim(isBossVisualEnraged ? 'phase2Idle' : 'phase1Idle');
              setLocalCultistAnim('idle');
              setBusy(false);
            }, 260);
          }, 340);
        }, 260);
      }, phaseChanged ? 280 : 140);
    }, settleMs);
  };

  const dispatchAction = async (request: CampaignActionRequest) => {
    if (inputLocked) {
      return;
    }
    setBusy(true);
    setError(null);

    const isRun = request.type === 'run';
    const isUseItem = request.type === 'use-item';
    const isComboHeavy = request.type === 'attack' && localComboCount >= 2;
    const isHeavy = isUseItem || request.type === 'skill' || isComboHeavy;
    const holdMs = isHeavy ? 540 : 380;

    if (!isRun) {
      if (!hasBoss) {
        setVisualCultistAlive(cultistAlive);
      }
      setDeferResultOverlay(true);
      if (request.type === 'attack') {
        setLocalComboCount(isComboHeavy ? 0 : localComboCount + 1);
      }
      setPlayerStrikeHoldMs(holdMs);
      setPlayerLungeKey((k) => k + 1);
      setLocalHeroAnim('walk');
      schedule(() => {
        setLocalHeroAnim(isHeavy ? 'heavySlash' : 'normalSlash');
      }, 260);
    } else {
      setLocalHeroAnim('walk');
    }

    if (activeModeDemo) {
      if (!demoBattle) {
        clearTimers();
        setVisualCultistAlive(null);
        setDeferResultOverlay(false);
        setLocalHeroAnim('idle');
        setBusy(false);
        return;
      }
      try {
        const skillId = request.type === 'skill' ? (request.skillId ?? activeSkillId) : null;
        const skillLevel = skills.find((row) => row.skillId === skillId)?.level ?? 1;
        const nextDemo = resolveCampaignAction(
          demoBattle,
          request.type === 'use-item' ? request : request.type,
          skillId,
          skillLevel,
          Math.random(),
          adventureBonus(skills),
        );
        setDemoBattle(nextDemo);
        playResolvedTurnAnimation(demoBattle, nextDemo, request, holdMs);
      } catch (err) {
        clearTimers();
        setVisualCultistAlive(null);
        setDeferResultOverlay(false);
        setLocalHeroAnim('idle');
        setBusy(false);
        const reason = err instanceof DomainError ? err.message : 'campaign_unavailable';
        setError(mapRejectionMessage(reason, t));
      }
      return;
    }

    const prevBattle = battle!;
    const result = await submitCampaignAction(request);
    if (!result.accepted) {
      clearTimers();
      setVisualCultistAlive(null);
      setDeferResultOverlay(false);
      setLocalHeroAnim('idle');
      setBusy(false);
      setError(mapRejectionMessage(result.reason, t));
      return;
    }
    playResolvedTurnAnimation(prevBattle, result.battle, request, holdMs);
  };

  const act = (action: CampaignAction, skillId?: string) => {
    const request: CampaignActionRequest =
      action === 'skill' ? { type: 'skill', skillId } : { type: action };
    void dispatchAction(request);
  };

  const onUseStoryItem = (itemId: string) => {
    if (inputLocked || !viewState.hasBoss || !ongoing) {
      return;
    }
    void dispatchAction({ type: 'use-item', itemId });
  };

  const earnedStoryItems = !activeModeDemo ? (summary?.earnedStoryItemIds ?? []) : [];
  const stageStoryDrop =
    !deferResultOverlay && viewState.outcome === 'victory'
      ? getStageStoryItemDrop(viewState.stageIndex)
      : null;
  const showArenaControls = ongoing || deferResultOverlay;
  const demoDropPending =
    activeModeDemo &&
    stageStoryDrop !== null &&
    !pickedDemoStageItem &&
    !demoOwnedItemIds.includes(stageStoryDrop.itemId);
  const realDropVisible =
    !activeModeDemo &&
    stageStoryDrop !== null &&
    earnedStoryItems.includes(stageStoryDrop.itemId);
  const arenaDroppedLoot: DroppedLootView | null =
    demoDropPending || realDropVisible ? stageStoryDrop : null;

  const onPickupDemoStageItem = () => {
    if (!stageStoryDrop || pickedDemoStageItem) {
      return;
    }
    setPickedDemoStageItem(true);
    setDemoOwnedItemIds((prev) =>
      prev.includes(stageStoryDrop.itemId) ? prev : [...prev, stageStoryDrop.itemId],
    );
  };

  const playerDisplayName = character?.name ?? t('campaign.combat.you');
  const hasNextDemoStage = activeModeDemo && viewState.stageIndex < CHAPTER_1_STAGE_COUNT - 1;
  const activeRewards = !activeModeDemo ? (summary?.rewards ?? lastRewards) : null;
  const isSettlementPending = !activeModeDemo && summary?.settlement === 'pending';
  const isSettlementUnconfirmed = !activeModeDemo && summary?.settlement === 'unconfirmed';

  return (
    <Screen>
      <View style={styles.topToolbar}>
        <View style={styles.topHeaderWrap}>
          <DestinationHeader
            eyebrow={t('campaign.eyebrow')}
            title={
              activeModeDemo
                ? `Chương 1 · Ải ${viewState.stageIndex + 1}/5${viewState.hasBoss ? ' (Trùm cuối)' : ''}`
                : t('campaign.battleTitle')
            }
            subtitle={
              activeModeDemo
                ? `Lượt ${viewState.turn} · ${viewState.hasBoss ? 'Boss 2 Phase' : `${viewState.cultistTotal} Quái Mini`}`
                : t('campaign.battleSubtitle', {
                    chapter: String(activeBattle.chapterIndex),
                    stage: String(activeBattle.stageIndex + 1),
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
                  resetOverlay(
                    battle.events.length,
                    Boolean(battle.boss),
                    battle.boss?.phase === 2 && battle.boss?.enrage === 'active',
                  );
                } else {
                  setDemoOwnedItemIds([]);
                  setHighestUnlockedStage(0);
                  startDemoStage(0, []);
                  setDemoMode(true);
                }
              }}
              disabled={inputLocked}
            />
          ) : null}
          {activeModeDemo ? (
            <Button
              tone="secondary"
              label="↺ Reset ải"
              onPress={() => startDemoStage(demoStageIndex)}
              disabled={inputLocked}
            />
          ) : null}
        </View>
      </View>

      {activeModeDemo ? (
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
      ) : activeBattle.chapterIndex === 1 && activeBattle.stageIndex > 0 ? (
        <View style={styles.stagePickerRow}>
          {Array.from({ length: activeBattle.stageIndex }, (_, idx) => (
            <View key={idx} style={styles.stagePickerItem}>
              <Button
                tone="secondary"
                label={`↺ Chơi lại Ải ${idx + 1}`}
                onPress={() => {
                  const unlockedOwned = ownedIdsFromUnlockedStages(activeBattle.stageIndex);
                  setHighestUnlockedStage((prev) => Math.max(prev, activeBattle.stageIndex));
                  setDemoOwnedItemIds((prev) => Array.from(new Set([...prev, ...unlockedOwned])));
                  startDemoStage(
                    idx,
                    Array.from(new Set([...demoOwnedRef.current, ...unlockedOwned])),
                  );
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
          isDarkMap={
            viewState.phase === 'transition_p2' ||
            (viewState.phase === 2 && viewState.enrageState === 'active')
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
          dyingCultistIndices={dyingCultistIndices}
          bossDefeated={bossDefeatedVisual}
          droppedLoot={arenaDroppedLoot}
          playerName={playerDisplayName}
          playerHp={viewState.playerHp}
          playerMaxHp={viewState.playerMaxHp}
          playerMp={viewState.playerMp}
          playerMaxMp={viewState.playerMaxMp}
        />
      </View>

      {showArenaControls ? (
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
              Vật phẩm đặc biệt ({viewState.storyItems.filter((item) => item.owned && !item.used).length}/{viewState.storyItems.length})
            </AppText>
            <View style={styles.itemList}>
              {viewState.storyItems.map((item) => {
                const canTrigger = viewState.hasBoss && item.available && !inputLocked;
                const badge = item.used
                  ? 'ĐÃ DÙNG'
                  : !item.owned
                    ? `CHƯA CÓ (ẢI ${item.sourceStageIndex + 1})`
                    : !viewState.hasBoss
                      ? 'DÙNG Ở ẢI 5'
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
                    highlight={canTrigger}
                    disabled={!canTrigger}
                    onPress={() => onUseStoryItem(item.id)}
                  />
                );
              })}
            </View>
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
            <AppText variant="caption" color={colors.parchmentDim}>
              Đang lưu kết quả trận đấu...
            </AppText>
          ) : null}
          {isSettlementUnconfirmed ? (
            <AppText variant="caption" color={colors.danger}>
              Chưa xác nhận được trạng thái lưu. Hãy quay lại Câu chuyện và kiểm tra lại tiến trình.
            </AppText>
          ) : null}
          {activeRewards && !isSettlementPending && !isSettlementUnconfirmed ? (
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
                const meta = storyItemMeta(
                  itemId,
                  itemId === 'ch1-shield-counter' ? 'break-shield' : 'suppress-enrage',
                );
                return (
                  <AppText key={itemId} variant="caption" color={colors.goldBright}>
                    🎁 Nhận vật phẩm cốt truyện: {meta.name}
                  </AppText>
                );
              })}
            </View>
          ) : null}

          <View style={styles.emptyActions}>
            {activeModeDemo && stageStoryDrop ? (
              <Button
                tone={demoDropPending ? 'primary' : 'secondary'}
                label={
                  demoOwnedItemIds.includes(stageStoryDrop.itemId) || pickedDemoStageItem
                    ? `✅ Đã sở hữu ${stageStoryDrop.name} (Dùng tại Ải 5)`
                    : `${stageStoryDrop.icon === 'scroll' ? '📜' : '🎒'} Nhặt ${stageStoryDrop.name}`
                }
                onPress={onPickupDemoStageItem}
                disabled={!demoDropPending}
              />
            ) : null}
            {hasNextDemoStage && viewState.outcome === 'victory' ? (
              <Button
                tone={demoDropPending ? 'secondary' : 'primary'}
                label={
                  viewState.stageIndex + 1 === 4
                    ? 'Sang Ải 5 (Trùm cuối · 2 Phase)'
                    : `Sang Ải ${viewState.stageIndex + 2} (${getChapter1CultistCount(viewState.stageIndex + 1)} quái)`
                }
                onPress={() => startDemoStage(viewState.stageIndex + 1)}
              />
            ) : null}
            {!activeModeDemo &&
            viewState.outcome === 'victory' &&
            !isSettlementPending &&
            !isSettlementUnconfirmed &&
            activeBattle.stageIndex < CHAPTER_1_STAGE_COUNT - 1 ? (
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
            {activeModeDemo ? (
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
                if (!activeModeDemo) {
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
