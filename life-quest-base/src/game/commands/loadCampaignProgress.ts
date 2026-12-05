import {
  getCampaignProgress,
  initializeCampaignProgress,
} from '@/data/repositories/campaignRepository';
import { getPlayer } from '@/data/repositories/playerRepository';
import { normalizeCampaignProgress } from '@/domain/catalog/campaign';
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
  if (!progress) {
    progress = await initializeCampaignProgress(defaultCampaignProgress(player.id, nowIso()));
    requireActiveAccount();
  }
  progress = normalizeCampaignProgress(progress);
  const latest = useCampaignStore.getState();
  const current = latest.progress;
  if (current?.playerId === player.id) {
    // Let an in-flight settlement publish its cursor with the result.
    if (latest.summary?.settlement === 'pending') return current;
    const readIsAtOrBehind = current.chapterIndex > progress.chapterIndex ||
      (current.chapterIndex === progress.chapterIndex && current.stagesCleared >= progress.stagesCleared);
    if (current !== initialProgress && readIsAtOrBehind) return current;
  }
  useCampaignStore.getState().setProgress(progress);
  return progress;
}
