import { getCharacterByPlayerId } from '@/data/repositories/characterRepository';
import { getInventory, listItems } from '@/data/repositories/inventoryRepository';
import { getPlayer } from '@/data/repositories/playerRepository';
import { listUnlockedAchievements } from '@/data/repositories/progressRepository';
import { listOccurrences, listQuests } from '@/data/repositories/questRepository';
import type {
  Character,
  Item,
  Player,
  PlayerInventory,
  Quest,
  QuestOccurrence,
  UnlockedAchievement,
} from '@/domain/types';

export interface GameSnapshot {
  player: Player;
  character: Character;
  quests: Quest[];
  occurrences: QuestOccurrence[];
  inventory: PlayerInventory;
  items: Item[];
  unlockedAchievements: UnlockedAchievement[];
}

export async function loadSnapshot(): Promise<GameSnapshot> {
  const player = await getPlayer();
  const [character, quests, occurrences, inventory, items, unlockedAchievements] = await Promise.all([
    getCharacterByPlayerId(player.id),
    listQuests(),
    listOccurrences(),
    getInventory(player.id),
    listItems(),
    listUnlockedAchievements(player.id),
  ]);

  return { player, character, quests, occurrences, inventory, items, unlockedAchievements };
}
