import { getDatabase } from '@/data/db/client';
import {
  getCharacterByPlayerId,
  listCharacterSkills,
  saveEquippedActiveSkills,
} from '@/data/repositories/characterRepository';
import { getPlayer } from '@/data/repositories/playerRepository';
import { DomainError } from '@/domain/errors';
import { findSkill } from '@/domain/catalog/skills';
import { MAX_EQUIPPED_ACTIVE_SKILLS } from '@/domain/rules';
import { ownedSkill } from '@/domain/services/skillService';
import { useSkillStore } from '@/stores/skillStore';

export async function setEquippedActiveSkills(skillIds: readonly string[]): Promise<void> {
  if (skillIds.length > MAX_EQUIPPED_ACTIVE_SKILLS) {
    throw new DomainError('skill_equip_full');
  }
  const unique = [...new Set(skillIds)];
  if (unique.length !== skillIds.length) {
    throw new DomainError('skill_equip_invalid');
  }

  const db = await getDatabase();
  const player = await getPlayer();
  const character = await getCharacterByPlayerId(player.id);
  const skills = await listCharacterSkills(character.id);

  for (const skillId of unique) {
    const skill = findSkill(skillId);
    if (!skill || skill.category !== 'active' || !ownedSkill(skills, skillId)) {
      throw new DomainError('skill_equip_invalid');
    }
  }

  await saveEquippedActiveSkills(character.id, unique);
  useSkillStore.getState().setEquippedActiveIds([...unique]);
}
