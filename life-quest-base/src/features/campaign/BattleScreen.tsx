import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { Button, Panel, Screen } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import {
  CHAPTER_ONE_BOSS_STAGE,
  campaignStageCount,
  findCampaignBossStage,
  findCampaignStage,
} from '@/domain/catalog/campaign';
import { DomainError } from '@/domain/errors';
import { CAMPAIGN_SKILL_MP_COST } from '@/domain/rules';
import {
  availableCampaignStoryItems,
  getCampaignBossPreparation,
} from '@/domain/services/bossCombatService';
import {
  defaultCampaignProgress,
  resolveCampaignAction,
} from '@/domain/services/combatService';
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
import { BattleSummaryPanel } from '@/features/campaign/BattleSummaryPanel';
import { BossPreparationCard } from '@/features/campaign/BossPreparationCard';
import {
  CHAPTER_1_STAGE_COUNT,
  computeAliveCultists,
  createDemoBattleState,
  getStageEnemyCount,
  getStageStoryItemDrop,
  mapStoryItemsForUi,
  ownedIdsFromUnlockedStages,
  storyItemMeta,
  type BossCombatViewState,
  type BossPhase,
  type DroppedLootView,
  type SpecialCounterItem,
} from '@/features/campaign/boss/bossStateAdapter';
import { CHAPTER_2_STAGE_COUNT } from '@/features/campaign/boss/chapter2Config';
import { SpecialItemButton } from '@/features/campaign/boss/SpecialItemButton';
import { submitCampaignAction } from '@/game/commands/performCampaignAction';
import { startCampaignBattle } from '@/game/commands/startCampaignBattle';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { useAuthStore } from '@/stores/authStore';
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
      return t('campaign.errors.battleBusy');
    case 'story_item_not_owned':
      return t('campaign.errors.itemNotOwned');
    case 'story_item_already_used':
      return t('campaign.errors.itemAlreadyUsed');
    case 'shield_inactive':
      return t('campaign.errors.shieldInactive');
    case 'enrage_inactive':
      return t('campaign.errors.enrageInactive');
    case 'poison_inactive':
      return t('campaign.errors.poisonInactive');
    case 'campaign_stage_mismatch':
    case 'battle_stale':
      return t('campaign.errors.stageMismatch');
    default:
      return t('campaign.errors.actionFailed');
  }
}

export function BattleScreen() {
  const accountId = useAuthStore((state) => state.user?.id);
  return <AccountBattleScreen key={accountId} accountId={accountId} />;
}

function AccountBattleScreen({ accountId }: { accountId: string | undefined }) {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{
    chapter?: string;
    replayStage?: string;
    unlocked?: string;
    noRelics?: string;
    preBattle?: string;
  }>();
  const { isMobile } = useLayoutMode();

  const battle = useCampaignStore((state) => state.battle?.playerId === accountId ? state.battle : null);
  const progress = useCampaignStore((state) => state.progress?.playerId === accountId ? state.progress : null);
  const summary = useCampaignStore((state) => state.summary?.playerId === accountId ? state.summary : null);
  const lastRewards = useCampaignStore((state) => state.summary?.playerId === accountId ? state.lastRewards : null);
  const actionInFlight = useCampaignStore((state) => state.actionInFlight);
  const character = usePlayerStore((state) => state.character?.playerId === accountId ? state.character : null);
  const inventory = useInventoryStore((state) => state.inventory?.playerId === accountId ? state.inventory : null);
  const items = useInventoryStore((state) => state.items);
  const skills = useSkillStore((state) => state.skills);
  const equippedActiveIds = useSkillStore((state) => state.equippedActiveIds);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [demoChapterIndex, setDemoChapterIndex] = useState(1);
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
  const [showBossGate, setShowBossGate] = useState(false);

  // Unified visual overlay state driven by CampaignBattleState.events (for both real & demo modes)
  const [localTransitioning, setLocalTransitioning] = useState(false);
  const [localComboCount, setLocalComboCount] = useState(0);
  const [holdPhaseOne, setHoldPhaseOne] = useState(false);
  const [heldPlayerHp, setHeldPlayerHp] = useState<number | null>(null);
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
  const [playerAdvancing, setPlayerAdvancing] = useState(false);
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
    (
      initialEventsCount: number,
      hasBoss: boolean,
      isBossEnraged: boolean,
      chapterIndex = 1,
    ) => {
      clearTimers();
      seenEventCountRef.current = initialEventsCount;
      setBusy(false);
      setEnemyAdvancing(false);
      setActiveCultistIndex(null);
      setVisualCultistAlive(null);
      setDyingCultistIndices([]);
      setBossDefeatedVisual(false);
      setDeferResultOverlay(false);
      setShowBossGate(hasBoss && chapterIndex === 1 && initialEventsCount <= 1);
      setLocalTransitioning(false);
      setLocalComboCount(0);
      setHoldPhaseOne(false);
      setHeldPlayerHp(null);
      setLocalHeroAnim('idle');
      setLocalAnim(isBossEnraged ? 'phase2Idle' : 'phase1Idle');
      setLocalCultistAnim('idle');
      setLocalVfx(null);
      setLocalDialogue(
        hasBoss
          ? chapterIndex === 3
            ? t('campaign.chapterThree.bossIntro')
            : chapterIndex === 2
              ? t('campaign.boss.combat.ch2IntroDialogue')
              : chapterIndex === 1
                ? t(isBossEnraged ? 'campaign.boss.combat.dialogueIntroEnrage' : 'campaign.boss.combat.dialogueIntroShield')
                : null
          : null,
      );
      setLocalFloating(null);
      setShakeKey(0);
      setFlashKey(0);
      setPlayerLungeKey(0);
      setPlayerAdvancing(false);
    },
    [clearTimers, t],
  );

  const startDemoStage = useCallback(
    (stageIndex: number, overrideOwnedIds?: readonly string[], overrideChapter?: number) => {
      const targetChapter = overrideChapter ?? demoChapterIndex;
      const ownedIds = overrideOwnedIds ?? demoOwnedRef.current;
      let nextDemo: CampaignBattleState;
      try {
        nextDemo = createDemoBattleState({
          chapterIndex: targetChapter,
          stageIndex,
          ownedItemIds: ownedIds,
          character,
          inventory,
          items,
          skills,
        });
      } catch (error) {
        if (!(error instanceof DomainError) || error.message !== 'boss_items_required') throw error;
        setError(t(targetChapter === 2 ? 'campaign.errors.goldenKeyRequired' : 'campaign.boss.prep.missingBlockedWarn'));
        return;
      }
      setPickedDemoStageItem(false);
      setError(null);
      setDemoChapterIndex(targetChapter);
      setDemoStageIndex(stageIndex);
      setDemoBattle(nextDemo);
      const isBossP2 =
        nextDemo.boss?.phase === 2 &&
        (nextDemo.boss.mechanic !== undefined || nextDemo.boss.enrage === 'active');
      resetOverlay(
        nextDemo.events.length,
        Boolean(nextDemo.boss),
        isBossP2,
        targetChapter,
      );
    },
    [character, demoChapterIndex, inventory, items, resetOverlay, skills, t],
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
      const isBossP2 =
        battle.boss?.phase === 2 &&
        (battle.boss.mechanic !== undefined || battle.boss.enrage === 'active');
      resetOverlay(
        battle.events.length,
        Boolean(battle.boss),
        isBossP2,
        battle.chapterIndex,
      );
    }
  }, [battle, demoMode, resetOverlay]);

  useEffect(() => {
    if (params.replayStage === undefined) {
      handledReplayKeyRef.current = null;
      return;
    }
    const parsedChapter = params.chapter ? Number.parseInt(params.chapter, 10) : 1;
    const targetChapter = parsedChapter >= 1 && parsedChapter <= 5 ? parsedChapter : 1;
    const targetStageCount = campaignStageCount(targetChapter) || CHAPTER_1_STAGE_COUNT;
    const replayKey = `${targetChapter}:${params.replayStage}:${params.unlocked ?? ''}:${params.noRelics ?? ''}`;
    if (handledReplayKeyRef.current === replayKey) {
      return;
    }
    const parsedStage = Number.parseInt(params.replayStage, 10);
    if (Number.isNaN(parsedStage) || parsedStage < 0 || parsedStage >= targetStageCount) {
      return;
    }
    handledReplayKeyRef.current = replayKey;
    const forceNoRelics = params.noRelics === '1';
    const parsedUnlocked = params.unlocked ? Number.parseInt(params.unlocked, 10) : parsedStage;
    const unlockedCap = Number.isNaN(parsedUnlocked)
      ? parsedStage
      : Math.max(parsedStage, Math.min(targetStageCount, parsedUnlocked));
    const replayOwned = forceNoRelics ? [] : ownedIdsFromUnlockedStages(unlockedCap, targetChapter);
    setHighestUnlockedStage((prev) =>
      Math.max(prev, Math.min(targetStageCount - 1, unlockedCap)),
    );
    if (forceNoRelics) {
      setDemoOwnedItemIds([]);
      startDemoStage(parsedStage, [], targetChapter);
    } else {
      setDemoOwnedItemIds((prev) => Array.from(new Set([...prev, ...replayOwned])));
      startDemoStage(
        parsedStage,
        Array.from(new Set([...demoOwnedRef.current, ...replayOwned])),
        targetChapter,
      );
    }
    setDemoMode(true);
  }, [params.chapter, params.noRelics, params.replayStage, params.unlocked, startDemoStage]);

  const activeModeDemo = demoMode || !battle;
  const activeBattle = activeModeDemo ? demoBattle : battle;

  if (!activeBattle) {
    return (
      <Screen>
        <DestinationHeader
          eyebrow={t('campaign.eyebrow')}
          title={t('campaign.battleTitle')}
          subtitle={error ?? t('campaign.errors.noBattle')}
        />
        <View style={styles.emptyActions}>
          <Button
            label={t('campaign.boss.combat.startDemoFromSt1')}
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

  const fallbackSkills =
    (activeModeDemo || activeBattle.chapterIndex === 2 || activeBattle.chapterIndex === 3) &&
    equippedActiveIds.length === 0
      ? ['power_strike']
      : [];
  const skillList: readonly string[] =
    equippedActiveIds.length > 0 ? equippedActiveIds : fallbackSkills;
  const activeSkillId =
    selectedSkillId && skillList.includes(selectedSkillId)
      ? selectedSkillId
      : (skillList[0] ?? null);
  const skillLabel = activeSkillId
    ? t(`skills.${activeSkillId}.name`, { defaultValue: activeSkillId })
    : t('campaign.actions.noSkill');

  const stageIndex = activeBattle.stageIndex;
  const currentChapter = activeBattle.chapterIndex;
  const isChapterOne = currentChapter === 1;
  const chapterStageCount = campaignStageCount(currentChapter) || CHAPTER_1_STAGE_COUNT;
  const currentStageSpec = findCampaignStage(currentChapter, stageIndex);
  const hasBoss = Boolean(activeBattle.boss);
  const cultistTotal = hasBoss ? 0 : getStageEnemyCount(currentChapter, stageIndex);
  const rawCultistAlive = !hasBoss
    ? computeAliveCultists(cultistTotal, activeBattle.enemy.hp, activeBattle.enemy.maxHp)
    : 0;
  const cultistAlive = !hasBoss ? (visualCultistAlive ?? rawCultistAlive) : 0;
  const bossState = activeBattle.boss;
  const ch2BossState = bossState?.mechanic === 'poison-quicksand' ? bossState : null;
  const ch1BossState = bossState && !bossState.mechanic ? bossState : null;
  const swampBossState = bossState?.mechanic === 'slime-poison' ? bossState : null;
  const poisonTurns = bossState?.mechanic ? bossState.poison?.turnsRemaining ?? 0 : 0;
  const availableItems = availableCampaignStoryItems(activeBattle);
  const availableItemIds = new Set(availableItems.map((entry) => entry.id));

  // On Boss stage, storyItems come directly from `boss.items`.
  // On pre-boss stages, display the chapter counter items (excluding unlock-entry keys) with ownership status.
  const chapterBossStage = findCampaignBossStage(currentChapter);
  const chapterBossStoryItems = chapterBossStage?.boss?.storyItems ?? [];
  const storyItems: readonly SpecialCounterItem[] = bossState
    ? mapStoryItemsForUi(bossState.items, availableItemIds, t)
    : chapterBossStoryItems
        .filter((item) => item.effect !== 'unlock-entry')
        .map((item) => {
          const meta = storyItemMeta(item.id, item.effect, t);
          const owned = activeModeDemo
            ? demoOwnedItemIds.includes(item.id)
            : getCampaignBossPreparation(
                progress ?? {
                  playerId: activeBattle.playerId,
                  chapterIndex: currentChapter,
                  stagesCleared: activeBattle.stageIndex,
                  updatedAt: '',
                },
                chapterBossStage ?? undefined,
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

  const phase: BossPhase = localTransitioning ? 'transition_p2' : holdPhaseOne ? 1 : (bossState?.phase ?? 1);
  const enemyDisplayName = hasBoss && isChapterOne
    ? t('campaign.boss.name')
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
    playerHp: heldPlayerHp ?? activeBattle.player.hp,
    playerMaxHp: activeBattle.player.maxHp,
    playerMp: activeBattle.player.mp,
    playerMaxMp: activeBattle.player.maxMp,
    phase,
    isShielded: ch1BossState?.shieldActive ?? false,
    enrageState: ch1BossState?.enrage ?? 'inactive',
    heroAnim: localHeroAnim,
    bossAnim: localAnim,
    activeVfx: localVfx,
    dialogue: localDialogue,
    floatingText: localFloating,
    floatingTone: localFloatingTone,
    outcome: activeBattle.outcome,
    turn: activeBattle.turn,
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
    isComboHeavy = false,
    startedAtMs = Date.now(),
  ) => {
    const isRun = request.type === 'run';
    const isUseItem = request.type === 'use-item';
    const isRealHeavy = isUseItem || request.type === 'skill' || isComboHeavy;
    const elapsedMs = Math.max(0, Date.now() - startedAtMs);
    const impactDelay = isRun ? 60 : Math.max(0, 420 - elapsedMs);
    const returnStartMs = isRun ? 60 : Math.max(impactDelay + 140, 260 + strikeHoldMs - elapsedMs);
    const returnDoneMs = returnStartMs + 240;

    const newEvents = nextBattle.events.slice(seenEventCountRef.current);
    seenEventCountRef.current = nextBattle.events.length;

    const playerHit = newEvents.find((ev) => ev.type === 'player-hit');
    const enemyHit = newEvents.find((ev) => ev.type === 'enemy-hit');
    const phaseChanged = newEvents.find((ev) => ev.type === 'phase-changed');
    const shieldBroken = newEvents.find((ev) => ev.type === 'shield-broken');
    const enrageSuppressed = newEvents.find((ev) => ev.type === 'enrage-suppressed');
    const poisonApplied = newEvents.find((ev) => ev.type === 'poison-applied');
    const poisonCleansed = newEvents.find((ev) => ev.type === 'poison-cleansed');
    const poisonTick = newEvents.find((ev) => ev.type === 'poison-tick');
    const quicksandApplied = newEvents.find((ev) => ev.type === 'quicksand-applied');
    const quicksandConsumed = newEvents.find((ev) => ev.type === 'quicksand-consumed');
    const slimeApplied = newEvents.find((ev) => ev.type === 'slime-applied');
    const slimeConsumed = newEvents.find((ev) => ev.type === 'slime-consumed');
    const runFailed = newEvents.find((ev) => ev.type === 'run-failed');

    if (isRun && !runFailed) {
      setDyingCultistIndices([]);
      setVisualCultistAlive(null);
      setDeferResultOverlay(false);
      setHeldPlayerHp(null);
      setHoldPhaseOne(false);
      setPlayerAdvancing(false);
      setLocalHeroAnim('idle');
      setBusy(false);
      return;
    }

    const prevHasBoss = Boolean(prevBattle.boss);
    const stageTotal = cultistTotal;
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

    schedule(() => {
      if (isRealHeavy || phaseChanged || shieldBroken || enrageSuppressed) {
        setFlashKey((k) => k + 1);
      }
      setShakeKey((k) => k + 1);

      if (!prevHasBoss) {
        setLocalCultistAnim('idle');
        setLocalVfx(
          isRealHeavy
            ? nextBattle.chapterIndex === 3
              ? 'dart_hit'
              : nextBattle.chapterIndex === 2
                ? 'sand_slash'
                : 'fireSlash'
            : null,
        );
        if (playerHit && playerHit.type === 'player-hit') {
          setLocalFloating(`-${playerHit.damage} HP`);
          setLocalFloatingTone('crit');
        } else if (runFailed) {
          setLocalFloating(t('campaign.boss.combat.floatRunFailed'));
          setLocalFloatingTone('enemy');
        }
      } else {
        setLocalVfx(
          isRealHeavy || shieldBroken || phaseChanged
            ? nextBattle.chapterIndex === 3
              ? 'dart_hit'
              : nextBattle.chapterIndex === 2
                ? 'sand_slash'
                : 'fireSlash'
            : null,
        );

        if (shieldBroken && shieldBroken.cause === 'item') {
          setLocalFloating(t('campaign.boss.combat.floatShieldBroken'));
          setLocalFloatingTone('break');
          setLocalDialogue(t('campaign.boss.combat.dialogueShieldBroken'));
        } else if (poisonCleansed) {
          setLocalFloating(t('campaign.boss.combat.floatPoisonCleansed'));
          setLocalFloatingTone('break');
        } else if (enrageSuppressed) {
          setLocalAnim('phase1Idle');
          setLocalFloating(t('campaign.boss.combat.floatEnrageSuppressed'));
          setLocalFloatingTone('break');
          setLocalDialogue(t('campaign.boss.combat.dialogueEnrageSuppressed'));
        } else if (phaseChanged) {
          setLocalTransitioning(true);
          setLocalAnim('transition');
          setLocalFloating(slimeConsumed && playerHit
            ? t('campaign.chapterThree.slimeHit', { damage: String(playerHit.damage) })
            : t(nextBattle.chapterIndex === 3 ? 'campaign.chapterThree.phaseTwo' : 'campaign.boss.combat.floatPhase2'));
          setLocalFloatingTone('break');
          if (nextBattle.chapterIndex <= 2) {
            setLocalDialogue(
              nextBattle.chapterIndex === 2
                ? t('campaign.boss.combat.ch2DialoguePhase2')
                : t('campaign.boss.combat.dialoguePhase2'),
            );
          }
        } else if (playerHit && playerHit.type === 'player-hit') {
          if (playerHit.shieldAbsorbed > 0) {
            setLocalFloating(
              t('campaign.boss.combat.floatShieldBlocked', {
                blocked: String(playerHit.shieldAbsorbed),
                damage: String(playerHit.damage),
              }),
            );
            setLocalFloatingTone('blocked');
          } else if (quicksandConsumed && quicksandConsumed.type === 'quicksand-consumed') {
            setLocalFloating(
              t('campaign.boss.combat.floatQuicksandConsumed', {
                damage: String(playerHit.damage),
                prevented: String(quicksandConsumed.damagePrevented),
              }),
            );
            setLocalFloatingTone('blocked');
          } else if (slimeConsumed) {
            setLocalFloating(t('campaign.chapterThree.slimeHit', { damage: String(playerHit.damage) }));
            setLocalFloatingTone('blocked');
          } else {
            setLocalFloating(`-${playerHit.damage} HP`);
            setLocalFloatingTone('crit');
          }
        } else if (runFailed) {
          setLocalFloating(t('campaign.boss.combat.floatRunFailed'));
          setLocalFloatingTone('enemy');
        }
      }
    }, impactDelay);

    const effectiveReturnDoneMs = isRun ? 120 : returnDoneMs;
    if (!isRun) {
      schedule(() => {
        setPlayerAdvancing(false);
        setLocalHeroAnim('walk');
        // Play monster death animation & Boss death explosion VFX AFTER character finishes full attack animation at target
        if (killedIndices.length > 0) {
          setDyingCultistIndices(killedIndices);
        }
        if (bossKilled) {
          setBossDefeatedVisual(true);
          setLocalVfx(
            nextBattle.chapterIndex === 3
              ? 'toad_death'
              : nextBattle.chapterIndex === 2
                ? 'death_explosion'
                : 'meteorImpact',
          );
        } else {
          setLocalVfx(null);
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
      setHoldPhaseOne(false);
      setDyingCultistIndices([]);
      setVisualCultistAlive(prevHasBoss ? null : nextAlive);
      setDeferResultOverlay(Boolean(poisonTick && nextBattle.outcome === 'defeat'));
      if (poisonTick) {
        setHeldPlayerHp(prevBattle.player.hp - poisonTick.damage);
        setLocalFloating(t('campaign.boss.combat.floatPoisonTick', { damage: String(poisonTick.damage) }));
        setLocalFloatingTone('enemy');
      } else if (nextBattle.outcome !== 'ongoing') {
        setHeldPlayerHp(null);
      }

      const isBossVisualEnraged =
        nextBattle.boss?.phase === 2 &&
        (nextBattle.boss.mechanic !== undefined || nextBattle.boss.enrage === 'active');
      if (prevHasBoss) {
        setLocalAnim(isBossVisualEnraged ? 'phase2Idle' : 'phase1Idle');
      } else {
        setLocalCultistAnim('idle');
      }

      if (nextBattle.outcome === 'victory') {
        const chapterTotal = campaignStageCount(nextBattle.chapterIndex) || CHAPTER_1_STAGE_COUNT;
        if (activeModeDemo) {
          const stageCap = Math.max(0, chapterTotal - 1);
          setHighestUnlockedStage((prev) =>
            Math.max(prev, Math.min(stageCap, nextBattle.stageIndex + 1)),
          );
        }
        setBusy(false);
        return;
      }

      if (!enemyHit) {
        if (nextBattle.outcome === 'defeat') {
          setLocalHeroAnim('death');
        }
        if (poisonTick) {
          schedule(() => {
            setHeldPlayerHp(null);
            setDeferResultOverlay(false);
            setBusy(false);
          }, 400);
          return;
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
          setHeldPlayerHp(null);
          setLocalHeroAnim(nextBattle.outcome === 'defeat' ? 'death' : 'hurt');
          if (enemyHit.type === 'enemy-hit') {
            setLocalFloating(
              poisonApplied
                ? t('campaign.boss.combat.floatEnemyPoison', {
                    damage: String(enemyHit.damage),
                  })
                : quicksandApplied
                  ? t('campaign.boss.combat.floatEnemyQuicksand', {
                      damage: String(enemyHit.damage),
                    })
                  : `-${enemyHit.damage} HP`,
            );
            setLocalFloatingTone('enemy');
          }
          if (!prevHasBoss) {
            setLocalCultistAnim('slash');
            setLocalVfx(
              nextBattle.chapterIndex === 3
                ? 'dart_hit'
                : nextBattle.chapterIndex === 2
                  ? 'sand_slash'
                  : null,
            );
          } else {
            const isCh1Shield =
              !nextBattle.boss?.mechanic && nextBattle.boss?.shieldActive;
            const isCh3Poison = nextBattle.chapterIndex === 3 && poisonApplied?.vfx === 'poison_gem';
            const isCh3Slime = nextBattle.chapterIndex === 3 && Boolean(slimeApplied);
            setLocalAnim(
              isCh3Poison
                ? 'phase2MeteorLeap'
                : isCh3Slime
                  ? 'phase1ShieldSlam'
                  : isBossVisualEnraged
                    ? 'phase2FlameTripleSlash'
                    : isCh1Shield
                      ? 'phase1ShieldSlam'
                      : 'phase1HeavyCleave',
            );
            setLocalVfx(
              poisonApplied?.vfx === 'venom_droplet' || poisonApplied?.vfx === 'poison_gem'
                ? poisonApplied.vfx
                : slimeApplied
                  ? slimeApplied.vfx
                  : quicksandApplied
                    ? quicksandApplied.vfx
                    : isBossVisualEnraged && nextBattle.chapterIndex === 1
                      ? 'fireTrail'
                      : null,
            );
          }

          schedule(() => {
            setEnemyAdvancing(false);
            setDeferResultOverlay(false);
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
      }, phaseChanged || poisonTick ? 280 : 140);
    }, settleMs);
  };

  const dispatchAction = async (request: CampaignActionRequest) => {
    if (inputLocked) {
      return;
    }
    setBusy(true);
    setError(null);
    setDeferResultOverlay(true);
    setHoldPhaseOne(swampBossState?.phase === 1);
    if (poisonTurns > 0) setHeldPlayerHp(activeBattle.player.hp);

    const startedAtMs = Date.now();
    const isRun = request.type === 'run';
    const isUseItem = request.type === 'use-item';
    const isComboHeavy = request.type === 'attack' && localComboCount >= 2;
    const isHeavy = isUseItem || request.type === 'skill' || isComboHeavy;
    const holdMs = isHeavy ? 760 : 480;

    if (!isRun) {
      if (!hasBoss) {
        setVisualCultistAlive(cultistAlive);
      }
      if (request.type === 'attack') {
        setLocalComboCount(isComboHeavy ? 0 : localComboCount + 1);
      }
      setPlayerStrikeHoldMs(holdMs);
      setPlayerAdvancing(true);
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
        setHeldPlayerHp(null);
        setHoldPhaseOne(false);
        setPlayerAdvancing(false);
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
        playResolvedTurnAnimation(demoBattle, nextDemo, request, holdMs, isComboHeavy, startedAtMs);
      } catch (err) {
        clearTimers();
        setVisualCultistAlive(null);
        setDeferResultOverlay(false);
        setHeldPlayerHp(null);
        setHoldPhaseOne(false);
        setPlayerAdvancing(false);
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
      setHeldPlayerHp(null);
      setHoldPhaseOne(false);
      setPlayerAdvancing(false);
      setLocalHeroAnim('idle');
      setBusy(false);
      setError(mapRejectionMessage(result.reason, t));
      return;
    }
    playResolvedTurnAnimation(prevBattle, result.battle, request, holdMs, isComboHeavy, startedAtMs);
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
      ? getStageStoryItemDrop(viewState.stageIndex, t, currentChapter)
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
  const hasNextDemoStage = activeModeDemo && viewState.stageIndex < chapterStageCount - 1;
  const activeRewards = !activeModeDemo ? (summary?.rewards ?? lastRewards) : null;

  return (
    <Screen>
      <View style={styles.topToolbar}>
        <View style={styles.topHeaderWrap}>
          <DestinationHeader
            eyebrow={t('campaign.eyebrow')}
            title={
              activeModeDemo
                ? t('campaign.boss.combat.demoTitle', {
                    chapter: String(currentChapter),
                    stage: String(viewState.stageIndex + 1),
                    total: String(chapterStageCount),
                    bossSuffix: viewState.hasBoss ? t('campaign.boss.combat.demoBossSuffix') : '',
                  })
                : t('campaign.battleTitle')
            }
            subtitle={
              activeModeDemo
                ? viewState.hasBoss
                  ? t('campaign.boss.combat.demoSubtitleBoss', {
                      turn: String(viewState.turn),
                    })
                  : currentChapter === 2 || currentChapter === 3
                    ? t('campaign.boss.combat.demoSubtitleEnemy', {
                        turn: String(viewState.turn),
                        count: String(viewState.cultistTotal),
                        enemy: enemyDisplayName,
                      })
                    : t('campaign.boss.combat.demoSubtitleCultist', {
                        turn: String(viewState.turn),
                        count: String(viewState.cultistTotal),
                      })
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
              label={
                demoMode
                  ? t('campaign.boss.combat.backToRealBattle')
                  : t('campaign.boss.combat.tryFromStage1')
              }
              onPress={() => {
                if (demoMode) {
                  setDemoMode(false);
                  const isRealP2 =
                    battle.boss?.phase === 2 &&
                    (battle.boss.mechanic !== undefined || battle.boss.enrage === 'active');
                  resetOverlay(
                    battle.events.length,
                    Boolean(battle.boss),
                    isRealP2,
                    battle.chapterIndex,
                  );
                } else {
                  setDemoOwnedItemIds([]);
                  setHighestUnlockedStage(0);
                  startDemoStage(0, [], battle.chapterIndex);
                  setDemoMode(true);
                }
              }}
              disabled={inputLocked}
            />
          ) : null}
          {activeModeDemo ? (
            <>
              <Button
                tone="secondary"
                label={t('campaign.boss.combat.resetStage')}
                onPress={() => startDemoStage(demoStageIndex)}
                disabled={inputLocked}
              />
              <Button
                tone="secondary"
                label={t('campaign.boss.combat.replayChapter', {
                  chapter: String(currentChapter),
                })}
                onPress={() => {
                  setDemoOwnedItemIds([]);
                  setHighestUnlockedStage(0);
                  startDemoStage(0, [], currentChapter);
                }}
                disabled={inputLocked}
              />
            </>
          ) : null}
        </View>
      </View>

      {activeModeDemo ? (
        <View style={styles.stagePickerRow}>
          {Array.from({ length: chapterStageCount }, (_, idx) => {
            const unlocked = idx <= highestUnlockedStage;
            const cleared = idx < highestUnlockedStage;
            const count = getStageEnemyCount(currentChapter, idx);
            const stageSpec = findCampaignStage(currentChapter, idx);
            const isBossTab = idx === chapterStageCount - 1;
            const baseLabel = isBossTab
              ? currentChapter >= 2 && stageSpec?.enemy.nameKey
                ? `${idx + 1}. ${t(stageSpec.enemy.nameKey)}`
                : t('campaign.boss.combat.stageTabBoss')
              : currentChapter === 2 && stageSpec?.enemy.nameKey
                ? `${idx + 1}. ${t(stageSpec.enemy.nameKey)} ×${count}`
                : currentChapter >= 3 && stageSpec?.enemy.nameKey
                  ? `${idx + 1}. ${t(stageSpec.enemy.nameKey)}`
                  : t('campaign.boss.combat.stageTabCultist', {
                      stage: String(idx + 1),
                      count: String(count),
                    });
            const label = !unlocked
              ? t('campaign.boss.prep.stageNodeLocked', { stage: String(idx + 1) })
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
      ) : (activeBattle.chapterIndex === 1 || activeBattle.chapterIndex === 2) && activeBattle.stageIndex > 0 ? (
        <View style={styles.stagePickerRow}>
          {Array.from({ length: activeBattle.stageIndex }, (_, idx) => (
            <View key={idx} style={styles.stagePickerItem}>
              <Button
                tone="secondary"
                label={t('campaign.boss.combat.replayStageBtn', { stage: String(idx + 1) })}
                onPress={() => {
                  const unlockedOwned = ownedIdsFromUnlockedStages(
                    activeBattle.stageIndex,
                    activeBattle.chapterIndex,
                  );
                  setHighestUnlockedStage((prev) => Math.max(prev, activeBattle.stageIndex));
                  setDemoOwnedItemIds((prev) => Array.from(new Set([...prev, ...unlockedOwned])));
                  startDemoStage(
                    idx,
                    Array.from(new Set([...demoOwnedRef.current, ...unlockedOwned])),
                    activeBattle.chapterIndex,
                  );
                  setDemoMode(true);
                }}
                disabled={inputLocked}
              />
            </View>
          ))}
        </View>
      ) : null}

      {isChapterOne && viewState.hasBoss && ongoing && showBossGate ? (
        <BossPreparationCard
          progress={
            progress ?? {
              ...defaultCampaignProgress(activeBattle.playerId, ''),
              stagesCleared: activeBattle.stageIndex,
            }
          }
          busy={inputLocked}
          variant="gate"
          overrideOwnedItemIds={
            bossState ? bossState.items.filter((item) => item.owned).map((item) => item.id) : undefined
          }
          isDemoGate={activeModeDemo}
          onToggleDemoRelics={(fullRelics) => {
            const nextIds = fullRelics ? ownedIdsFromUnlockedStages(CHAPTER_1_STAGE_COUNT - 1) : [];
            setDemoOwnedItemIds(nextIds);
            startDemoStage(CHAPTER_1_STAGE_COUNT - 1, nextIds);
          }}
          onFightCurrent={() => setShowBossGate(false)}
          onCommenceGateBattle={() => setShowBossGate(false)}
          onReplayStage={(stageIdx) => {
            setHighestUnlockedStage((prev) => Math.max(prev, stageIdx));
            startDemoStage(stageIdx);
            setDemoMode(true);
          }}
          onPracticeBossWithoutRelics={() => {
            setDemoOwnedItemIds([]);
            startDemoStage(CHAPTER_1_STAGE_COUNT - 1, []);
          }}
          onEquipSkills={() => router.push('/character')}
        />
      ) : (
        <>
          <View style={styles.combatStack}>
            <BossHud
          chapterIndex={currentChapter}
          stageIndex={stageIndex}
          encounterKey={currentStageSpec?.encounterKey}
          poisonTurns={poisonTurns}
          slimePenalty={swampBossState?.slime?.attackPenaltyPercent ?? 0}
          quicksandPenalty={ch2BossState?.quicksand?.skillPenaltyPercent ?? 0}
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
          chapterIndex={currentChapter}
          stageIndex={stageIndex}
          encounterKey={currentStageSpec?.encounterKey}
          mapKey={currentStageSpec?.mapKey}
          poisonTurns={poisonTurns}
          quicksandPenalty={ch2BossState?.quicksand?.skillPenaltyPercent ?? 0}
          slimePenalty={swampBossState?.slime?.attackPenaltyPercent ?? 0}
          hasBoss={viewState.hasBoss}
          cultistTotal={viewState.cultistTotal}
          cultistAlive={viewState.cultistAlive}
          cultistAnim={viewState.cultistAnim}
          heroAnim={viewState.heroAnim}
          phase={viewState.phase}
          isDarkMap={
            viewState.phase === 'transition_p2' ||
            (viewState.phase === 2 &&
              (currentChapter === 2 || currentChapter === 3 || viewState.enrageState === 'active'))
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
          playerAdvancing={playerAdvancing}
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
              {t('campaign.boss.combat.loadoutHeader')}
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
                {t('campaign.boss.combat.noSkillHint')}
              </AppText>
            )}
            <View style={styles.primaryActionsRow}>
              <View style={styles.actionFlex}>
                <Button
                  tone={localComboCount >= 2 ? 'primary' : 'secondary'}
                  label={
                    localComboCount >= 2
                      ? t('campaign.boss.combat.heavyComboBtn')
                      : `${t('campaign.actions.attack')} (${localComboCount}/2)`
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
                      : t('campaign.boss.combat.noSkillBtn')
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
              {t('campaign.boss.combat.specialItemsHeader', {
                ready: String(
                  viewState.storyItems.filter((item) => item.owned && !item.used).length,
                ),
                total: String(viewState.storyItems.length),
              })}
            </AppText>
            <View style={styles.itemList}>
              {viewState.storyItems.map((item) => {
                const canTrigger = viewState.hasBoss && item.available && !inputLocked;
                const badge = item.used
                  ? t('campaign.boss.combat.badgeUsed')
                  : !item.owned
                    ? t('campaign.boss.combat.badgeMissing', {
                        stage: String(item.sourceStageIndex + 1),
                      })
                    : !viewState.hasBoss && chapterBossStage
                      ? t('campaign.boss.combat.badgeBossOnly', { stage: String(chapterBossStage.stageIndex + 1) })
                      : item.available
                        ? t('campaign.boss.combat.badgeReady')
                        : t('campaign.boss.combat.badgeWaitPhase');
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
        <BattleSummaryPanel
          battle={activeBattle}
          enemyName={enemyDisplayName}
          isDemo={activeModeDemo}
          summary={summary}
          rewards={activeRewards}
          earnedStoryItems={earnedStoryItems}
          stageStoryDrop={stageStoryDrop}
          demoDropPending={demoDropPending}
          demoItemAlreadyOwned={
            stageStoryDrop !== null &&
            (demoOwnedItemIds.includes(stageStoryDrop.itemId) || pickedDemoStageItem)
          }
          hasNextDemoStage={hasNextDemoStage}
          inputLocked={inputLocked}
          onPickupDemoStageItem={onPickupDemoStageItem}
          onNextDemoStage={() => startDemoStage(viewState.stageIndex + 1)}
          onFightNextRealStage={() => {
            void (async () => {
              setBusy(true);
              setError(null);
              try {
                await startCampaignBattle();
              } catch {
                setError(t('campaign.errors.unavailable'));
              } finally {
                setBusy(false);
              }
            })();
          }}
          onReplayCurrentDemoStage={() => startDemoStage(viewState.stageIndex)}
          onReplayChapter={() => {
            setDemoOwnedItemIds([]);
            setHighestUnlockedStage(0);
            startDemoStage(0, [], currentChapter);
            setDemoMode(true);
          }}
          onReplaySourceStageForRelic={(sourceStageIdx) => {
            setHighestUnlockedStage((prev) => Math.max(prev, sourceStageIdx));
            startDemoStage(sourceStageIdx);
            setDemoMode(true);
          }}
          onGoQuests={() => {
            if (!activeModeDemo) {
              useCampaignStore.getState().setBattle(null);
            }
            setDemoMode(false);
            router.replace('/quests');
          }}
          onReturnToRoad={() => {
            if (!activeModeDemo) {
              useCampaignStore.getState().setBattle(null);
            }
            setDemoMode(false);
            router.replace('/campaign');
          }}
        />
      )}

      <Panel style={styles.logPanel}>
        <AppText variant="label" color={colors.parchmentDim}>
          {t('campaign.boss.combat.battleLogHeader')}
        </AppText>
        <ScrollView style={styles.log}>
          {viewState.log.map((line, index) => (
            <AppText key={`${line}-${index}`} variant="caption" style={styles.logLine}>
              • {line}
            </AppText>
          ))}
        </ScrollView>
      </Panel>
        </>
      )}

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
