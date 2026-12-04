import {
  getCampaignProgress,
  saveCampaignProgress,
} from '@/data/repositories/campaignRepository';
import { getPlayer } from '@/data/repositories/playerRepository';
import { DomainError } from '@/domain/errors';
import { defaultCampaignProgress } from '@/domain/services/combatService';
import type { CampaignProgress } from '@/domain/types';
import { nowIso } from '@/lib/time';
import { useAuthStore } from '@/stores/authStore';
import { useCampaignStore } from '@/stores/campaignStore';

export async function loadCampaignProgress(): Promise<CampaignProgress> {
  const accountId = useAuthStore.getState().user?.id;
  const player = await getPlayer();
  const requireActiveAccount = () => {
    if (player.id !== accountId || useAuthStore.getState().user?.id !== accountId) {
      throw new DomainError('battle_stale');
    }
  };
  requireActiveAccount();
  let progress = await getCampaignProgress(player.id);
  requireActiveAccount();
  if (!progress) {
    progress = defaultCampaignProgress(player.id, nowIso());
    await saveCampaignProgress(progress);
    requireActiveAccount();
  }
  useCampaignStore.getState().setProgress(progress);
  return progress;
}
