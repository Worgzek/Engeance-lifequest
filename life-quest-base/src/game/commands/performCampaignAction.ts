import { getDatabase } from '@/data/db/client';
import { getCampaignProgress, saveCampaignProgress } from '@/data/repositories/campaignRepository';
import {
  getCharacterByPlayerId,
  saveCharacter,
} from '@/data/repositories/characterRepository';
import { getInventory, insertInventoryEntry, listItems } from '@/data/repositories/inventoryRepository';
import { getPlayer, savePlayer } from '@/data/repositories/playerRepository';
import { EQUIPMENT_CATALOG } from '@/domain/catalog/items';
import { findCampaignStage } from '@/domain/catalog/campaign';
import { DomainError } from '@/domain/errors';
import {
  advanceCampaignProgress,
  defaultCampaignProgress,
  planCampaignRewards,
  resolveCampaignAction,
} from '@/domain/services/combatService';
import { applyExperience } from '@/domain/services/levelService';
import { adventureBonus } from '@/domain/services/skillService';
import type { CampaignAction, CampaignBattleState } from '@/domain/types';
import { syncAdventureSkills } from '@/game/skills/syncAdventureSkills';
import { createId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { useCampaignStore } from '@/stores/campaignStore';
import { useInventoryStore } from '@/stores/inventoryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useSkillNoticeStore, useSkillStore } from '@/stores/skillStore';

export async function performCampaignAction(
  action: CampaignAction,
  activeSkillId?: string,
): Promise<CampaignBattleState> {
  const current = useCampaignStore.getState().battle;
  if (!current || current.outcome !== 'ongoing') {
    throw new DomainError('battle_over');
  }

  const db = await getDatabase();
  const player = await getPlayer();
  const character = await getCharacterByPlayerId(player.id);
  const skills = useSkillStore.getState().skills;
  const equipped = useSkillStore.getState().equippedActiveIds;
  const skillId = action === 'skill' ? (activeSkillId ?? equipped[0] ?? null) : null;
  if (action === 'skill' && (!skillId || !equipped.includes(skillId))) {
    throw new DomainError('skill_equip_invalid');
  }
  const ownedLevels = Object.fromEntries(skills.map((row) => [row.skillId, row.level]));
  const bonus = adventureBonus(skills);
  const roll = Math.random();
  const next = resolveCampaignAction(
    current,
    action,
    skillId,
    skillId ? (ownedLevels[skillId] ?? 1) : 1,
    roll,
    bonus,
  );

  if (next.outcome === 'ongoing' || next.outcome === 'fled') {
    useCampaignStore.getState().setBattle(next);
    if (next.outcome === 'fled') {
      useCampaignStore.getState().setLastRewards({
        experience: 0,
        gold: 0,
        lootItemId: null,
        goldLost: 0,
      });
    }
    return next;
  }

  const stage = findCampaignStage(next.chapterIndex, next.stageIndex);
  if (!stage) {
    throw new DomainError('campaign_missing');
  }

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
  let progress = (await getCampaignProgress(player.id)) ?? defaultCampaignProgress(player.id, updatedAt);
  let nextPlayer = { ...player, updatedAt };
  let nextCharacter = { ...character, updatedAt };

  await db.withTransactionAsync(async () => {
    if (next.outcome === 'defeat') {
      nextPlayer = {
        ...nextPlayer,
        gold: Math.max(0, nextPlayer.gold - rewards.goldLost),
      };
      await savePlayer(nextPlayer);
    }

    if (next.outcome === 'victory') {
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
      await saveCharacter(nextCharacter);

      if (rewards.lootItemId) {
        await insertInventoryEntry({
          id: createId(),
          playerId: player.id,
          itemId: rewards.lootItemId,
          quantity: 1,
          acquiredAt: updatedAt,
        });
      }

      progress = advanceCampaignProgress(progress, stage, updatedAt);
      await saveCampaignProgress(progress);

      const adventure = await syncAdventureSkills(nextCharacter, skills, updatedAt);
      useSkillStore.getState().setSkills(adventure.skills);
      if (adventure.newSkillIds.length > 0) {
        useSkillNoticeStore.getState().show(adventure.newSkillIds);
      }
    }
  });

  const refreshedInventory = await getInventory(player.id);
  usePlayerStore.getState().setProfile(nextPlayer, nextCharacter);
  useInventoryStore.getState().setInventory(refreshedInventory, items);
  useCampaignStore.getState().setProgress(progress);
  useCampaignStore.getState().setBattle(next);
  useCampaignStore.getState().setLastRewards(rewards);
  return next;
}
