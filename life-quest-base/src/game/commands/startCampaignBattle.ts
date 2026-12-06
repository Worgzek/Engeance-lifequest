import {
  getCampaignProgress,
  initializeCampaignProgress,
} from '@/data/repositories/campaignRepository';
import { getCharacterByPlayerId } from '@/data/repositories/characterRepository';
import { getInventory, listItems } from '@/data/repositories/inventoryRepository';
import { getPlayer } from '@/data/repositories/playerRepository';
import { normalizeCampaignProgress } from '@/domain/catalog/campaign';
import { DomainError } from '@/domain/errors';
import {
  defaultCampaignProgress,
  nextPlayableStage,
  startCampaignBattle as startBattle,
} from '@/domain/services/combatService';
import { adventureBonus } from '@/domain/services/skillService';
import type { CampaignBattleState } from '@/domain/types';
import { nowIso } from '@/lib/time';
import { useAuthStore } from '@/stores/authStore';
import { useCampaignStore } from '@/stores/campaignStore';
import { useSkillStore } from '@/stores/skillStore';

export async function startCampaignBattle(): Promise<CampaignBattleState> {
  const store = useCampaignStore.getState();
  const accountId = useAuthStore.getState().user?.id;
  if (!store.beginAction()) throw new DomainError('battle_busy');
  try {
    const player = await getPlayer();
    const requireActiveAccount = () => {
      if (player.id !== accountId || useAuthStore.getState().user?.id !== accountId) {
        throw new DomainError('battle_stale');
      }
    };
    requireActiveAccount();
    const character = await getCharacterByPlayerId(player.id);
    const inventory = await getInventory(player.id);
    const items = await listItems();
    const storedProgress = await getCampaignProgress(player.id);
    requireActiveAccount();
    const progress = normalizeCampaignProgress(
      storedProgress ?? await initializeCampaignProgress(defaultCampaignProgress(player.id, nowIso())),
    );
    requireActiveAccount();
    const previousSummary = useCampaignStore.getState().summary;
    if (
      previousSummary?.settlement === 'unconfirmed' &&
      previousSummary.playerId === player.id &&
      previousSummary.stageId === nextPlayableStage(progress)?.id
    ) {
      throw new DomainError('campaign_settlement_unconfirmed');
    }
    const skills = useSkillStore.getState().skills;
    const bonus = adventureBonus(skills);
    const battle = startBattle(progress, character, inventory, items, bonus, skills);
    store.publishBattle(battle, null, progress);
    return battle;
  } finally {
    store.endAction();
  }
}
