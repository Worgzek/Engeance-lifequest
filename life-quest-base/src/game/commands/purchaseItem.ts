import { getDatabase } from '@/data/db/client';
import { getInventory, insertInventoryEntry } from '@/data/repositories/inventoryRepository';
import { getCharacterByPlayerId, listCharacterSkills } from '@/data/repositories/characterRepository';
import { getPlayer, savePlayer } from '@/data/repositories/playerRepository';
import { DomainError } from '@/domain/errors';
import { achievementRewardNotice } from '@/domain/services/rewardNotice';
import { purchaseItemRecord } from '@/domain/services/equipmentService';
import { equippedSlotsFrom, settleAchievements } from '@/game/achievements/settleAchievements';
import type { Character, Player, PlayerInventory } from '@/domain/types';
import { createId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { useInventoryStore } from '@/stores/inventoryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/progressStore';
import { useRewardNoticeStore } from '@/stores/rewardNoticeStore';
import { useSkillNoticeStore, useSkillStore } from '@/stores/skillStore';

/** Buy one catalog item. Gold and inventory change together, or not at all. */
export async function purchaseItem(itemId: string): Promise<PlayerInventory> {
  const db = await getDatabase();
  const purchasedAt = nowIso();
  const published: {
    player: Player | null;
    character: Character | null;
    inventory: PlayerInventory | null;
    grants: Awaited<ReturnType<typeof settleAchievements>>['grants'];
    unlocks: Awaited<ReturnType<typeof settleAchievements>>['unlocks'];
    skills: Awaited<ReturnType<typeof settleAchievements>>['skills'];
    newSkillIds: string[];
    levelsGained: number;
  } = {
    player: null,
    character: null,
    inventory: null,
    grants: [],
    unlocks: [],
    skills: [],
    newSkillIds: [],
    levelsGained: 0,
  };

  await db.withTransactionAsync(async () => {
    const player = await getPlayer();
    const character = await getCharacterByPlayerId(player.id);
    const inventory = await getInventory(player.id);
    const skills = await listCharacterSkills(character.id);
    const result = purchaseItemRecord({
      player,
      inventory,
      itemId,
      entryId: createId(),
      purchasedAt,
    });
    await savePlayer(result.player);
    await insertInventoryEntry(result.entry);
    const settlement = await settleAchievements({
      player: result.player,
      character,
      completions: [],
      skills,
      ownedItemIds: result.inventory.entries.map((entry) => entry.itemId),
      equippedSlots: equippedSlotsFrom(result.inventory.equipment),
      scope: 'collection',
      now: new Date(purchasedAt),
      unlockedAt: purchasedAt,
    });
    published.player = settlement.player;
    published.character = settlement.character;
    published.inventory = result.inventory;
    published.grants = settlement.grants;
    published.unlocks = settlement.unlocks;
    published.skills = settlement.skills;
    published.newSkillIds = settlement.newSkillIds;
    published.levelsGained = settlement.levelsGained;
  });

  if (!published.player || !published.character || !published.inventory) {
    throw new DomainError('not_found');
  }

  usePlayerStore.getState().setProfile(published.player, published.character);
  useInventoryStore.getState().setInventory(published.inventory, useInventoryStore.getState().items);
  useSkillStore.getState().setSkills(published.skills);
  if (published.newSkillIds.length > 0) {
    useSkillNoticeStore.getState().show(published.newSkillIds);
  }
  if (published.unlocks.length > 0) {
    useProgressStore.getState().addUnlocked(published.unlocks);
    useRewardNoticeStore.getState().show(
      achievementRewardNotice({
        level: published.character.level,
        levelsGained: published.levelsGained,
        milestones: published.grants,
      }),
    );
  }
  return published.inventory;
}
