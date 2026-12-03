import { saveCharacter } from '@/data/repositories/characterRepository';
import { savePlayer } from '@/data/repositories/playerRepository';
import {
  insertUnlockedAchievement,
  listUnlockedAchievements,
  saveAchievementStreak,
} from '@/data/repositories/progressRepository';
import {
  activeDailyStreak,
  activeWeeklyStreak,
  applyAchievementRewards,
  latestDailyPeriod,
  latestWeeklyPeriod,
  occupiedSlotCount,
  ownedCatalogItemIds,
  planMilestoneUnlocks,
  pointsSpent,
  type AchievementScope,
  type CompletionFact,
  type MilestoneGrant,
} from '@/domain/services/achievementService';
import type { Character, CharacterSkill, Player, QuestCompletion, UnlockedAchievement } from '@/domain/types';
import { syncAdventureSkills } from '@/game/skills/syncAdventureSkills';

export interface AchievementSettlement {
  player: Player;
  character: Character;
  grants: MilestoneGrant[];
  unlocks: UnlockedAchievement[];
  skills: CharacterSkill[];
  newSkillIds: string[];
  levelsGained: number;
}

/**
 * Evaluates one scope, stores each new milestone with the reward copied at unlock time,
 * then grants that reward. It does not evaluate again after the grant.
 */
export async function settleAchievements(input: {
  player: Player;
  character: Character;
  completions: readonly QuestCompletion[];
  skills: readonly CharacterSkill[];
  ownedItemIds: readonly string[];
  equippedSlots: number;
  scope: AchievementScope;
  now: Date;
  unlockedAt: string;
}): Promise<AchievementSettlement> {
  const existing = await listUnlockedAchievements(input.player.id);
  const facts: CompletionFact[] = input.completions.map((completion) => ({
    questId: completion.questId,
    questType: completion.recordedQuestType,
    category: completion.recordedCategory,
    periodKey: completion.recordedPeriodKey,
  }));
  const grants = planMilestoneUnlocks(
    {
      facts,
      level: input.character.level,
      lifetimeGoldEarned: input.player.lifetimeGoldEarned,
      pointsSpent: pointsSpent(input.character.stats),
      skillsUnlocked: input.skills.length,
      ownedItemIds: ownedCatalogItemIds(input.ownedItemIds),
      equippedSlots: input.equippedSlots,
      today: input.now,
    },
    existing.map((entry) => entry.milestoneId),
    input.scope,
  );
  const rewarded = applyAchievementRewards(input.player, input.character, grants, input.unlockedAt);
  const unlocks = grants.map((grant) => ({
    playerId: input.player.id,
    achievementId: grant.achievementId,
    milestoneId: grant.milestoneId,
    unlockedAt: input.unlockedAt,
    goldAwarded: grant.gold,
    experienceAwarded: grant.experience,
  }));
  if (grants.length > 0) {
    await savePlayer(rewarded.player);
    await saveCharacter(rewarded.character);
    for (const row of unlocks) {
      await insertUnlockedAchievement(row);
    }
  }
  if (input.scope === 'quest') {
    await saveAchievementStreak({
      playerId: input.player.id,
      dailyStreak: activeDailyStreak(facts, input.now),
      dailyLastPeriod: latestDailyPeriod(facts),
      weeklyStreak: activeWeeklyStreak(facts, input.now),
      weeklyLastPeriod: latestWeeklyPeriod(facts),
    });
  }
  const adventure = await syncAdventureSkills(rewarded.character, input.skills, input.unlockedAt);
  return {
    player: rewarded.player,
    character: rewarded.character,
    grants,
    unlocks,
    skills: adventure.skills,
    newSkillIds: adventure.newSkillIds,
    levelsGained: rewarded.levelsGained,
  };
}

export function equippedSlotsFrom(equipment: {
  weaponItemId: string | null;
  armorItemId: string | null;
  accessoryItemId: string | null;
}): number {
  return occupiedSlotCount([equipment.weaponItemId, equipment.armorItemId, equipment.accessoryItemId]);
}
