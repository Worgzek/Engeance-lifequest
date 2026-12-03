import { getDatabase } from '@/data/db/client';
import { getCharacterByPlayerId, saveCharacter } from '@/data/repositories/characterRepository';
import { getPlayer, savePlayer } from '@/data/repositories/playerRepository';
import { DomainError } from '@/domain/errors';
import { reviseCharacterProfileRecord } from '@/domain/services/characterService';
import type { Character, Player } from '@/domain/types';
import { nowIso } from '@/lib/time';
import { usePlayerStore } from '@/stores/playerStore';

/** Rename the character, change the avatar, or both, in one transaction. */
export async function reviseCharacterProfile(input: {
  name?: string;
  avatarId?: string;
}): Promise<void> {
  const db = await getDatabase();
  const updatedAt = nowIso();
  const published: { player: Player | null; character: Character | null } = {
    player: null,
    character: null,
  };

  await db.withTransactionAsync(async () => {
    const player = await getPlayer();
    const character = await getCharacterByPlayerId(player.id);
    const next = reviseCharacterProfileRecord(player, character, input, updatedAt);
    await savePlayer(next.player);
    await saveCharacter(next.character);
    published.player = next.player;
    published.character = next.character;
  });

  if (!published.player || !published.character) {
    throw new DomainError('not_found');
  }

  usePlayerStore.getState().setProfile(published.player, published.character);
}
