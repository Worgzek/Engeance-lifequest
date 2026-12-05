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
  const initialProgress = useCampaignStore.getState().progress;
  const player = await getPlayer();
  const requireActiveAccount = () => {
    if (player.id !== accountId || useAuthStore.getState().user?.id !== accountId) {
      throw new DomainError('battle_stale');
    }
  };
  requireActiveAccount();
  let progress = await getCampaignProgress(player.id);
  requireActiveAccount();
  const latest = useCampaignStore.getState();
  const current = latest.progress;
  if (current?.playerId === player.id) {
    // Let an in-flight settlement publish its cursor with the result.
    if (latest.summary?.settlement === 'pending') return current;
    const readIsAtOrBehind = !progress || current.chapterIndex > progress.chapterIndex ||
      (current.chapterIndex === progress.chapterIndex && current.stagesCleared >= progress.stagesCleared);
    if (current !== initialProgress && readIsAtOrBehind) return current;
  }
  if (!progress) {
    progress = defaultCampaignProgress(player.id, nowIso());
    await saveCampaignProgress(progress);
    requireActiveAccount();
  }
  useCampaignStore.getState().setProgress(progress);
  return progress;
}
