import { getDatabase } from '@/data/db/client';
import { getCharacterByPlayerId, listCharacterSkills, saveCharacter } from '@/data/repositories/characterRepository';
import { getPlayer } from '@/data/repositories/playerRepository';
import { DomainError } from '@/domain/errors';
import { achievementRewardNotice } from '@/domain/services/rewardNotice';
import {
  allocateAttributePoints,
  type AttributeSpend,
} from '@/domain/services/characterService';
import { settleAchievements } from '@/game/achievements/settleAchievements';
import type { Character, Player } from '@/domain/types';
import { nowIso } from '@/lib/time';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/progressStore';
import { useRewardNoticeStore } from '@/stores/rewardNoticeStore';
import { useSkillNoticeStore, useSkillStore } from '@/stores/skillStore';

/** Spend unspent attribute points and persist the character in one transaction. */
export async function allocateAttributes(spend: AttributeSpend): Promise<void> {
  const db = await getDatabase();
  const updatedAt = nowIso();
  const published: {
    player: Player | null;
    character: Character | null;
    settlement: Awaited<ReturnType<typeof settleAchievements>> | null;
  } = {
    player: null,
    character: null,
    settlement: null,
  };

  await db.withTransactionAsync(async () => {
    const player = await getPlayer();
    const character = await getCharacterByPlayerId(player.id);
    const skills = await listCharacterSkills(character.id);
    const next = allocateAttributePoints(character, spend, updatedAt);
    await saveCharacter(next);
    const settlement = await settleAchievements({
      player,
      character: next,
      completions: [],
      skills,
      ownedItemIds: [],
      equippedSlots: 0,
      scope: 'attributes',
      now: new Date(updatedAt),
      unlockedAt: updatedAt,
    });
    published.player = settlement.player;
    published.character = settlement.character;
    published.settlement = settlement;
  });

  if (!published.player || !published.character || !published.settlement) {
    throw new DomainError('not_found');
  }

  usePlayerStore.getState().setProfile(published.player, published.character);
  useSkillStore.getState().setSkills(published.settlement.skills);
  if (published.settlement.newSkillIds.length > 0) {
    useSkillNoticeStore.getState().show(published.settlement.newSkillIds);
  }
  if (published.settlement.unlocks.length > 0) {
    useProgressStore.getState().addUnlocked(published.settlement.unlocks);
    useRewardNoticeStore.getState().show(
      achievementRewardNotice({
        level: published.character.level,
        levelsGained: published.settlement.levelsGained,
        milestones: published.settlement.grants,
      }),
    );
  }
}
