import { getDatabase } from '@/data/db/client';
import {
  getCharacterByPlayerId,
  listCharacterSkills,
  listEquippedActiveSkills,
  saveCharacter,
  upsertCharacterSkill,
} from '@/data/repositories/characterRepository';
import { getPlayer } from '@/data/repositories/playerRepository';
import { raiseSkillRank as raiseRank } from '@/domain/services/skillService';
import { nowIso } from '@/lib/time';
import { usePlayerStore } from '@/stores/playerStore';
import { useSkillStore } from '@/stores/skillStore';

export async function raiseSkillRank(skillId: string): Promise<void> {
  const db = await getDatabase();
  const player = await getPlayer();
  const character = await getCharacterByPlayerId(player.id);
  const skills = await listCharacterSkills(character.id);
  const result = raiseRank(character, skills, skillId, nowIso());

  await db.withTransactionAsync(async () => {
    await saveCharacter(result.character);
    const changed = result.skills.find((row) => row.skillId === skillId);
    if (changed) {
      await upsertCharacterSkill(changed);
    }
  });

  const equipped = await listEquippedActiveSkills(character.id);
  usePlayerStore.getState().setProfile(player, result.character);
  useSkillStore.getState().setSkills(result.skills);
  useSkillStore.getState().setEquippedActiveIds(equipped);
}
