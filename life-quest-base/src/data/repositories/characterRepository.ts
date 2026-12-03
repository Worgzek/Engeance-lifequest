import { PersistenceError } from '@/data/errors';
import { supabase, throwIfError } from '@/data/supabase/client';
import { parseCharacter } from '@/domain/schemas';
import type { Character, CharacterSkill } from '@/domain/types';

interface CharacterRow {
  id: string;
  player_id: string;
  name: string;
  class_id: string | null;
  avatar_id: string | null;
  level: number;
  experience: number;
  unspent_stat_points: number;
  unspent_skill_points: number;
  strength: number;
  vitality: number;
  intelligence: number;
  agility: number;
  wisdom: number;
  created_at: string;
  updated_at: string;
}

function toCharacter(row: CharacterRow): Character {
  return parseCharacter({
    id: row.id,
    playerId: row.player_id,
    name: row.name,
    classId: row.class_id,
    avatarId: row.avatar_id,
    level: row.level,
    experience: row.experience,
    unspentStatPoints: row.unspent_stat_points,
    unspentSkillPoints: row.unspent_skill_points ?? 0,
    stats: {
      strength: row.strength,
      vitality: row.vitality,
      intelligence: row.intelligence,
      agility: row.agility,
      wisdom: row.wisdom,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export async function getCharacterByPlayerId(playerId: string): Promise<Character> {
  const { data, error } = await supabase
    .from('characters')
    .select(
      'id, player_id, name, class_id, avatar_id, level, experience, unspent_stat_points, unspent_skill_points, strength, vitality, intelligence, agility, wisdom, created_at, updated_at',
    )
    .eq('player_id', playerId)
    .maybeSingle();
  throwIfError(error, 'Could not load the character save.');
  if (!data) {
    throw new PersistenceError('No character save exists.');
  }
  return toCharacter(data as CharacterRow);
}

export async function saveCharacter(character: Character): Promise<void> {
  const { data, error } = await supabase
    .from('characters')
    .update({
      name: character.name,
      class_id: character.classId,
      avatar_id: character.avatarId,
      level: character.level,
      experience: character.experience,
      unspent_stat_points: character.unspentStatPoints,
      unspent_skill_points: character.unspentSkillPoints,
      strength: character.stats.strength,
      vitality: character.stats.vitality,
      intelligence: character.stats.intelligence,
      agility: character.stats.agility,
      wisdom: character.stats.wisdom,
      updated_at: character.updatedAt,
    })
    .eq('id', character.id)
    .select('id');
  throwIfError(error, 'The character save could not be updated.');
  if (!data?.length) {
    throw new PersistenceError('The character save could not be updated.');
  }
}

export async function insertCharacter(character: Character): Promise<void> {
  const { error } = await supabase.from('characters').insert({
    id: character.id,
    player_id: character.playerId,
    name: character.name,
    class_id: character.classId,
    avatar_id: character.avatarId,
    level: character.level,
    experience: character.experience,
    unspent_stat_points: character.unspentStatPoints,
    unspent_skill_points: character.unspentSkillPoints,
    strength: character.stats.strength,
    vitality: character.stats.vitality,
    intelligence: character.stats.intelligence,
    agility: character.stats.agility,
    wisdom: character.stats.wisdom,
    created_at: character.createdAt,
    updated_at: character.updatedAt,
  });
  throwIfError(error, 'Could not create the character save.');
}

export async function listCharacterSkills(characterId: string): Promise<CharacterSkill[]> {
  const { data, error } = await supabase
    .from('character_skills')
    .select('character_id, skill_id, skill_level, unlocked_at')
    .eq('character_id', characterId);
  throwIfError(error, 'Could not load character skills.');
  return (data ?? []).map((row) => ({
    characterId: row.character_id as string,
    skillId: row.skill_id as string,
    level: (row.skill_level as number) ?? 1,
    unlockedAt: row.unlocked_at as string,
  }));
}

export async function upsertCharacterSkill(skill: CharacterSkill): Promise<void> {
  const { error } = await supabase.from('character_skills').upsert(
    {
      character_id: skill.characterId,
      skill_id: skill.skillId,
      unlocked_at: skill.unlockedAt,
      skill_level: skill.level,
    },
    { onConflict: 'character_id,skill_id' },
  );
  throwIfError(error, 'Could not save the skill.');
}

/** @deprecated Prefer upsertCharacterSkill for ranked skills. */
export async function insertCharacterSkill(skill: CharacterSkill): Promise<void> {
  await upsertCharacterSkill({ ...skill, level: skill.level ?? 1 });
}

export async function listEquippedActiveSkills(characterId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('character_equipped_skills')
    .select('skill_id, slot')
    .eq('character_id', characterId)
    .order('slot', { ascending: true });
  throwIfError(error, 'Could not load equipped skills.');
  return (data ?? []).map((row) => row.skill_id as string);
}

export async function saveEquippedActiveSkills(
  characterId: string,
  skillIds: readonly string[],
): Promise<void> {
  const { error: deleteError } = await supabase
    .from('character_equipped_skills')
    .delete()
    .eq('character_id', characterId);
  throwIfError(deleteError, 'Could not clear equipped skills.');

  const rows = skillIds
    .map((skillId, slot) =>
      skillId
        ? {
            character_id: characterId,
            skill_id: skillId,
            slot,
          }
        : null,
    )
    .filter((row): row is { character_id: string; skill_id: string; slot: number } => row !== null);

  if (rows.length === 0) {
    return;
  }

  const { error } = await supabase.from('character_equipped_skills').insert(rows);
  throwIfError(error, 'Could not save equipped skills.');
}
