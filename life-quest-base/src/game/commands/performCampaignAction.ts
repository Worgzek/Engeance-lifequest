import { getDatabase } from '@/data/db/client';
import { getCampaignProgress, saveCampaignProgress } from '@/data/repositories/campaignRepository';
import {
  getCharacterByPlayerId,
  saveCharacter,
} from '@/data/repositories/characterRepository';
import { getInventory, insertInventoryEntry, listItems } from '@/data/repositories/inventoryRepository';
import { getPlayer, savePlayer } from '@/data/repositories/playerRepository';
import { EQUIPMENT_CATALOG } from '@/domain/catalog/items';
import { findCampaignStage, getCampaignStageStoryItems, normalizeCampaignProgress } from '@/domain/catalog/campaign';
import { DomainError } from '@/domain/errors';
import {
  advanceCampaignProgress,
  defaultCampaignProgress,
  nextPlayableStage,
  planCampaignRewards,
  resolveCampaignAction,
} from '@/domain/services/combatService';
import { applyExperience } from '@/domain/services/levelService';
import { adventureBonus } from '@/domain/services/skillService';
import {
  CAMPAIGN_ACTION_REJECTIONS,
  type CampaignAction,
  type CampaignActionRequest,
  type CampaignActionResult,
  type CampaignBattleState,
  type CampaignBattleSummary,
  type CampaignProgress,
} from '@/domain/types';
import { syncAdventureSkills } from '@/game/skills/syncAdventureSkills';
import { createId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { useAuthStore } from '@/stores/authStore';
import { useCampaignStore } from '@/stores/campaignStore';
import { useInventoryStore } from '@/stores/inventoryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useSkillNoticeStore, useSkillStore } from '@/stores/skillStore';

export async function performCampaignAction(
  action: CampaignAction,
  activeSkillId?: string,
): Promise<CampaignBattleState> {
  const result = await submitCampaignAction(
    action === 'skill' ? { type: 'skill', skillId: activeSkillId } : { type: action },
  );
  if (!result.accepted) throw new DomainError(result.reason);
  if (result.summary?.settlement === 'unconfirmed') {
    throw new DomainError('campaign_settlement_unconfirmed');
  }
  return result.battle;
}

export async function submitCampaignAction(request: CampaignActionRequest): Promise<CampaignActionResult> {
  const store = useCampaignStore.getState();
  const current = store.battle;
  if (store.actionInFlight) return { accepted: false, reason: 'battle_busy' };
  if (!current || current.outcome !== 'ongoing') return { accepted: false, reason: 'battle_over' };
  if (!store.beginAction()) return { accepted: false, reason: 'battle_busy' };
  try {
    const battle = await executeTurn(current, request);
    const latest = useCampaignStore.getState();
    if (latest.battle !== battle) return { accepted: false, reason: 'battle_stale' };
    return { accepted: true, battle, summary: latest.summary };
  } catch (error) {
    const reason = error instanceof DomainError
      ? CAMPAIGN_ACTION_REJECTIONS.find((code) => code === error.message)
      : undefined;
    return { accepted: false, reason: reason ?? 'campaign_unavailable' };
  } finally {
    store.endAction();
  }
}

async function executeTurn(current: CampaignBattleState, request: CampaignActionRequest): Promise<CampaignBattleState> {
  const store = useCampaignStore.getState();
  const ownsActiveAccount = () => useAuthStore.getState().user?.id === current.playerId;
  const requireActiveAccount = () => {
    if (!ownsActiveAccount()) throw new DomainError('battle_stale');
  };
  const player = await getPlayer();
  if (!ownsActiveAccount() || player.id !== current.playerId || useCampaignStore.getState().battle !== current) {
    throw new DomainError('battle_stale');
  }
  const skills = useSkillStore.getState().skills;
  const equipped = useSkillStore.getState().equippedActiveIds;
  const fallbackActive =
    (current.chapterIndex === 2 || current.chapterIndex === 3) && equipped.length === 0
      ? ['power_strike']
      : equipped;
  const actionType = request?.type;
  const skillId = actionType === 'skill' ? (request.skillId ?? fallbackActive[0] ?? null) : null;
  if (actionType === 'skill' && (!skillId || !fallbackActive.includes(skillId))) {
    throw new DomainError('skill_equip_invalid');
  }
  const skillLevel = skills.find((row) => row.skillId === skillId)?.level ?? 1;
  const bonus = adventureBonus(skills);
  const next = resolveCampaignAction(
    current,
    actionType === 'use-item' ? request : actionType,
    skillId,
    skillLevel,
    Math.random(),
    bonus,
  );

  if (next.outcome === 'ongoing') {
    store.publishBattle(next, null);
    return next;
  }

  const summary = {
    playerId: player.id,
    stageId: next.stageId,
    outcome: next.outcome,
    earnedStoryItemIds: [],
  };
  if (next.outcome === 'fled') {
    store.publishBattle(next, {
      ...summary,
      settlement: 'not-required',
      rewards: { experience: 0, gold: 0, lootItemId: null, goldLost: 0 },
    });
    return next;
  }

  const stage = findCampaignStage(next.chapterIndex, next.stageIndex);
  if (!stage) {
    throw new DomainError('campaign_missing');
  }

  const db = await getDatabase();
  const character = await getCharacterByPlayerId(player.id);
  const inventory = await getInventory(player.id);
  const items = await listItems();
  const owned = inventory.entries.map((entry) => entry.itemId);
  const rewards = planCampaignRewards(
    stage,
    next.outcome,
    player.gold,
    owned,
    EQUIPMENT_CATALOG.map((item) => item.id),
    Math.random(),
    bonus,
  );

  const updatedAt = nowIso();
  const storedProgress = await getCampaignProgress(player.id);
  requireActiveAccount();
  if (useCampaignStore.getState().battle !== current) throw new DomainError('battle_stale');
  const previousProgress = normalizeCampaignProgress(storedProgress ?? defaultCampaignProgress(player.id, updatedAt));
  if (nextPlayableStage(previousProgress)?.id !== stage.id) {
    throw new DomainError('campaign_stage_mismatch');
  }
  const progress = next.outcome === 'victory' ? advanceCampaignProgress(previousProgress, stage, updatedAt) : previousProgress;
  let nextPlayer = { ...player, updatedAt };
  let nextCharacter = { ...character, updatedAt };
  const pending: CampaignBattleSummary = { ...summary, settlement: 'pending', rewards: null };
  store.setSummary(pending);

  const currentSettlement = () => {
    const latest = useCampaignStore.getState();
    if (latest.summary !== pending || (latest.battle !== current && latest.battle !== null)) return null;
    if (!ownsActiveAccount()) {
      // Discard this account's pending view only if it still owns the campaign store.
      latest.setProgress(null);
      return null;
    }
    return latest;
  };
  const finishSettlement = (result: CampaignBattleSummary, savedProgress?: CampaignProgress) => {
    const latest = currentSettlement();
    // A dismissed battle still needs its save result, including the replay guard.
    if (latest) latest.publishBattle(latest.battle === current ? next : null, result, savedProgress);
  };

  // The existing repository wrapper sequences requests. A failed write can leave partial changes.
  try {
    await db.withTransactionAsync(async () => {
      requireActiveAccount();
      if (next.outcome === 'defeat') {
        nextPlayer = {
          ...nextPlayer,
          gold: Math.max(0, nextPlayer.gold - rewards.goldLost),
        };
        await savePlayer(nextPlayer);
      } else {
        const gained = applyExperience(nextCharacter, rewards.experience);
        nextCharacter = {
          ...nextCharacter,
          level: gained.level,
          experience: gained.experience,
          unspentStatPoints: gained.unspentStatPoints,
          unspentSkillPoints: gained.unspentSkillPoints,
        };
        nextPlayer = {
          ...nextPlayer,
          gold: nextPlayer.gold + rewards.gold,
          lifetimeGoldEarned: nextPlayer.lifetimeGoldEarned + rewards.gold,
        };
        await savePlayer(nextPlayer);
        requireActiveAccount();
        await saveCharacter(nextCharacter);
        requireActiveAccount();
        if (rewards.lootItemId) {
          await insertInventoryEntry({
            id: createId(),
            playerId: player.id,
            itemId: rewards.lootItemId,
            quantity: 1,
            acquiredAt: updatedAt,
          });
          requireActiveAccount();
        }
        await saveCampaignProgress(progress);
      }
    });
  } catch {
    finishSettlement({ ...summary, settlement: 'unconfirmed', rewards: null });
    return next;
  }

  if (!currentSettlement()) return next;
  usePlayerStore.getState().setProfile(nextPlayer, nextCharacter);

  let refreshRequired = false;
  if (next.outcome === 'victory') {
    try {
      const adventure = await syncAdventureSkills(nextCharacter, skills, updatedAt);
      if (currentSettlement()) {
        useSkillStore.getState().setSkills(adventure.skills);
        if (adventure.newSkillIds.length > 0) useSkillNoticeStore.getState().show(adventure.newSkillIds);
      }
    } catch {
      refreshRequired = true;
    }
  }
  try {
    const refreshedInventory = await getInventory(player.id);
    if (currentSettlement()) {
      useInventoryStore.getState().setInventory(refreshedInventory, items);
    }
  } catch {
    refreshRequired = true;
  }

  const earnedStoryItemIds = next.outcome === 'victory'
    ? getCampaignStageStoryItems(stage).map(({ id }) => id)
    : [];
  const confirmed: CampaignBattleSummary = {
    ...summary,
    earnedStoryItemIds,
    settlement: 'confirmed',
    rewards,
    refreshRequired,
  };
  finishSettlement(confirmed, progress);
  return next;
}
