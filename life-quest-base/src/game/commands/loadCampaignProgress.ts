import { getDatabase } from '@/data/db/client';
import {
  getCampaignProgress,
  saveCampaignProgress,
} from '@/data/repositories/campaignRepository';
import { getPlayer } from '@/data/repositories/playerRepository';
import { defaultCampaignProgress } from '@/domain/services/combatService';
import type { CampaignProgress } from '@/domain/types';
import { nowIso } from '@/lib/time';
import { useCampaignStore } from '@/stores/campaignStore';

export async function loadCampaignProgress(): Promise<CampaignProgress> {
  const db = await getDatabase();
  const player = await getPlayer();
  let progress = await getCampaignProgress(player.id);
  if (!progress) {
    progress = defaultCampaignProgress(player.id, nowIso());
    await saveCampaignProgress(progress);
  }
  useCampaignStore.getState().setProgress(progress);
  return progress;
}
