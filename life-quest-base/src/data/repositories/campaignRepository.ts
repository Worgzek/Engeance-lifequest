import { supabase, throwIfError } from '@/data/supabase/client';
import { PersistenceError } from '@/data/errors';
import { DomainError } from '@/domain/errors';
import { campaignProgressSchema } from '@/domain/schemas';
import type { CampaignProgress } from '@/domain/types';

interface ProgressRow {
  player_id: string;
  chapter_index: number;
  stages_cleared: number;
  updated_at: string;
}

function toProgress(row: ProgressRow, playerId: string): CampaignProgress {
  const parsed = campaignProgressSchema.safeParse({
    playerId: row.player_id,
    chapterIndex: row.chapter_index,
    stagesCleared: row.stages_cleared,
    updatedAt: row.updated_at,
  });
  if (!parsed.success || parsed.data.playerId !== playerId) throw new DomainError('campaign_progress_invalid');
  return parsed.data;
}

export async function getCampaignProgress(playerId: string): Promise<CampaignProgress | null> {
  const { data, error } = await supabase
    .from('campaign_progress')
    .select('player_id, chapter_index, stages_cleared, updated_at')
    .eq('player_id', playerId)
    .maybeSingle();
  throwIfError(error, 'Could not load campaign progress.');
  return data ? toProgress(data as ProgressRow, playerId) : null;
}

function toRow(progress: CampaignProgress): ProgressRow {
  return {
    player_id: progress.playerId,
    chapter_index: progress.chapterIndex,
    stages_cleared: progress.stagesCleared,
    updated_at: progress.updatedAt,
  };
}

export async function initializeCampaignProgress(progress: CampaignProgress): Promise<CampaignProgress> {
  const { error } = await supabase.from('campaign_progress').upsert(
    toRow(progress),
    { onConflict: 'player_id', ignoreDuplicates: true },
  );
  throwIfError(error, 'Could not initialize campaign progress.');
  const saved = await getCampaignProgress(progress.playerId);
  if (!saved) throw new PersistenceError('The initialized campaign save could not be loaded.');
  return saved;
}

export async function saveCampaignProgress(progress: CampaignProgress): Promise<void> {
  const { error } = await supabase.from('campaign_progress').upsert(toRow(progress), { onConflict: 'player_id' });
  throwIfError(error, 'Could not save campaign progress.');
}
