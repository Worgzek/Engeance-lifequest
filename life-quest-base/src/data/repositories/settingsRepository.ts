import { requireUserId, supabase, throwIfError } from '@/data/supabase/client';

export async function getSetting(key: string): Promise<string | null> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('settings')
    .select('value')
    .eq('player_id', userId)
    .eq('key', key)
    .maybeSingle();
  throwIfError(error, 'Could not load setting.');
  return data?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const userId = await requireUserId();
  const { error } = await supabase.from('settings').upsert(
    {
      player_id: userId,
      key,
      value,
    },
    { onConflict: 'player_id,key' },
  );
  throwIfError(error, 'Could not save setting.');
}
