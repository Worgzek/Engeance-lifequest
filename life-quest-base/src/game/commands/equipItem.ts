import { getDatabase } from '@/data/db/client';
import { getCharacterByPlayerId, listCharacterSkills } from '@/data/repositories/characterRepository';
import { getInventory, saveEquipment } from '@/data/repositories/inventoryRepository';
import { getPlayer } from '@/data/repositories/playerRepository';
import { DomainError } from '@/domain/errors';
import { achievementRewardNotice } from '@/domain/services/rewardNotice';
import { equipItemRecord, type EquipResult } from '@/domain/services/equipmentService';
import { equippedSlotsFrom, settleAchievements } from '@/game/achievements/settleAchievements';
import { nowIso } from '@/lib/time';
import { useInventoryStore } from '@/stores/inventoryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/progressStore';
import { useRewardNoticeStore } from '@/stores/rewardNoticeStore';
import { useSkillNoticeStore, useSkillStore } from '@/stores/skillStore';

/** Equip an owned item. The character's stored attributes are left as they are. */
export async function equipItem(itemId: string): Promise<EquipResult> {
  const db = await getDatabase();
  const published: {
    result: EquipResult | null;
    settlement: Awaited<ReturnType<typeof settleAchievements>> | null;
  } = { result: null, settlement: null };

  await db.withTransactionAsync(async () => {
    const player = await getPlayer();
    const character = await getCharacterByPlayerId(player.id);
    const inventory = await getInventory(player.id);
    const skills = await listCharacterSkills(character.id);
    const result = equipItemRecord(inventory, itemId);
    await saveEquipment(result.inventory.equipment);
    const unlockedAt = nowIso();
    const settlement = await settleAchievements({
      player,
      character,
      completions: [],
      skills,
      ownedItemIds: result.inventory.entries.map((entry) => entry.itemId),
      equippedSlots: equippedSlotsFrom(result.inventory.equipment),
      scope: 'equipment',
      now: new Date(unlockedAt),
      unlockedAt,
    });
    published.result = result;
    published.settlement = settlement;
  });

  if (!published.result || !published.settlement) {
    throw new DomainError('not_found');
  }

  useInventoryStore.getState().setInventory(published.result.inventory, useInventoryStore.getState().items);
  usePlayerStore.getState().setProfile(published.settlement.player, published.settlement.character);
  useSkillStore.getState().setSkills(published.settlement.skills);
  if (published.settlement.newSkillIds.length > 0) {
    useSkillNoticeStore.getState().show(published.settlement.newSkillIds);
  }
  if (published.settlement.unlocks.length > 0) {
    useProgressStore.getState().addUnlocked(published.settlement.unlocks);
    useRewardNoticeStore.getState().show(
      achievementRewardNotice({
        level: published.settlement.character.level,
        levelsGained: published.settlement.levelsGained,
        milestones: published.settlement.grants,
      }),
    );
  }
  return published.result;
}
