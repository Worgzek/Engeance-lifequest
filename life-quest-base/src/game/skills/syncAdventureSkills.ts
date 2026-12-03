import { upsertCharacterSkill } from '@/data/repositories/characterRepository';
import { planAdventureUnlocks } from '@/domain/services/skillService';
import type { Character, CharacterSkill } from '@/domain/types';

/** Persist any adventure skills the character has earned by level. */
export async function syncAdventureSkills(
  character: Character,
  skills: readonly CharacterSkill[],
  unlockedAt: string,
): Promise<{ skills: CharacterSkill[]; newSkillIds: string[] }> {
  const extras = planAdventureUnlocks(character, skills, unlockedAt);
  for (const row of extras) {
    await upsertCharacterSkill(row);
  }
  return {
    skills: [...skills, ...extras],
    newSkillIds: extras.map((row) => row.skillId),
  };
}
