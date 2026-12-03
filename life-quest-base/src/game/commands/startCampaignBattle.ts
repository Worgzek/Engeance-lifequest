import { getDatabase } from '@/data/db/client';
import {
  getCampaignProgress,
  saveCampaignProgress,
} from '@/data/repositories/campaignRepository';
import { getCharacterByPlayerId } from '@/data/repositories/characterRepository';
import { getInventory, listItems } from '@/data/repositories/inventoryRepository';
import { getPlayer } from '@/data/repositories/playerRepository';
import { DomainError } from '@/domain/errors';
import {
  defaultCampaignProgress,
  startCampaignBattle as startBattle,
} from '@/domain/services/combatService';
import { adventureBonus } from '@/domain/services/skillService';
import type { CampaignBattleState } from '@/domain/types';
import { nowIso } from '@/lib/time';
import { useCampaignStore } from '@/stores/campaignStore';
import { useSkillStore } from '@/stores/skillStore';

export async function startCampaignBattle(): Promise<CampaignBattleState> {
  const db = await getDatabase();
  const player = await getPlayer();
  const character = await getCharacterByPlayerId(player.id);
  const inventory = await getInventory(player.id);
  const items = await listItems();
  let progress = await getCampaignProgress(player.id);
  if (!progress) {
    progress = defaultCampaignProgress(player.id, nowIso());
    await saveCampaignProgress(progress);
  }
  const skills = useSkillStore.getState().skills;
  const bonus = adventureBonus(skills);
  const battle = startBattle(progress, character, inventory, items, bonus, skills);
  useCampaignStore.getState().setProgress(progress);
  useCampaignStore.getState().setBattle(battle);
  useCampaignStore.getState().setLastRewards(null);
  return battle;
}
