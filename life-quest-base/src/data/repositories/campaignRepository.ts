import { supabase, throwIfError } from '@/data/supabase/client';
import type { CampaignProgress } from '@/domain/types';

interface ProgressRow {
  player_id: string;
  chapter_index: number;
  stages_cleared: number;
  updated_at: string;
}

function toProgress(row: ProgressRow): CampaignProgress {
  return {
    playerId: row.player_id,
    chapterIndex: row.chapter_index,
    stagesCleared: row.stages_cleared,
    updatedAt: row.updated_at,
  };
}

export async function getCampaignProgress(playerId: string): Promise<CampaignProgress | null> {
  const { data, error } = await supabase
    .from('campaign_progress')
    .select('player_id, chapter_index, stages_cleared, updated_at')
    .eq('player_id', playerId)
    .maybeSingle();
  throwIfError(error, 'Could not load campaign progress.');
  return data ? toProgress(data as ProgressRow) : null;
}

export async function saveCampaignProgress(progress: CampaignProgress): Promise<void> {
  const { error } = await supabase.from('campaign_progress').upsert(
    {
      player_id: progress.playerId,
      chapter_index: progress.chapterIndex,
      stages_cleared: progress.stagesCleared,
      updated_at: progress.updatedAt,
    },
    { onConflict: 'player_id' },
  );
  throwIfError(error, 'Could not save campaign progress.');
}
