import { DomainError } from '@/domain/errors';
import { CHARACTER_NAME_MAX, CHARACTER_NAME_MIN } from '@/domain/rules';
import { createBaseStats } from '@/domain/services/statsService';
import {
  AVATAR_IDS,
  STAT_KEYS,
  type AvatarId,
  type Character,
  type CharacterClassId,
  type CharacterStats,
  type Player,
  type StatKey,
} from '@/domain/types';

export type NameValidationCode = 'required' | 'too_short' | 'too_long' | 'invalid';

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;

export function validateCharacterName(raw: string): NameValidationCode | null {
  const name = raw.trim();
  if (name.length === 0) {
    return 'required';
  }
  if (name.length < CHARACTER_NAME_MIN) {
    return 'too_short';
  }
  if (name.length > CHARACTER_NAME_MAX) {
    return 'too_long';
  }
  if (!NAME_PATTERN.test(name)) {
    return 'invalid';
  }
  return null;
}

export interface NewCharacterDraft {
  player: Player;
  character: Character;
}

export function buildNewCharacter(input: {
  playerId: string;
  characterId: string;
  name: string;
  classId: CharacterClassId;
  avatarId: AvatarId;
  createdAt: string;
}): NewCharacterDraft {
  const nameError = validateCharacterName(input.name);
  if (nameError) {
    throw new DomainError(nameError);
  }

  const name = input.name.trim();
  const player: Player = {
    id: input.playerId,
    displayName: name,
    gold: 0,
    lifetimeGoldEarned: 0,
    onboardingCompleted: true,
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
  };
  const character: Character = {
    id: input.characterId,
    playerId: input.playerId,
    name,
    classId: input.classId,
    avatarId: input.avatarId,
    level: 1,
    experience: 0,
    unspentStatPoints: 0,
    unspentSkillPoints: 0,
    stats: createBaseStats(),
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
  };

  return { player, character };
}

export type AttributeSpend = Partial<Record<StatKey, number>>;

/**
 * Spend unspent points on stored attributes. Class bonuses are not written here.
 * One point raises one attribute by one. The spend is all or nothing.
 */
export function allocateAttributePoints(
  character: Character,
  spend: AttributeSpend,
  updatedAt: string,
): Character {
  const stats: CharacterStats = { ...character.stats };
  let total = 0;

  for (const key of STAT_KEYS) {
    const amount = spend[key] ?? 0;
    if (!Number.isInteger(amount) || amount < 0) {
      throw new DomainError('allocation_invalid');
    }
    stats[key] += amount;
    total += amount;
  }

  if (total === 0) {
    throw new DomainError('allocation_invalid');
  }
  if (total > character.unspentStatPoints) {
    throw new DomainError('points_short');
  }

  return {
    ...character,
    stats,
    unspentStatPoints: character.unspentStatPoints - total,
    updatedAt,
  };
}

function isAvatarId(value: string): value is AvatarId {
  return (AVATAR_IDS as readonly string[]).includes(value);
}

/**
 * Rename the character and change the avatar. The class is left as stored.
 * The player display name follows the character name.
 */
export function reviseCharacterProfileRecord(
  player: Player,
  character: Character,
  input: { name?: string; avatarId?: string },
  updatedAt: string,
): { player: Player; character: Character } {
  if (input.name === undefined && input.avatarId === undefined) {
    throw new DomainError('invalid');
  }

  let nextPlayer = player;
  let nextCharacter = character;

  if (input.name !== undefined) {
    const code = validateCharacterName(input.name);
    if (code) {
      throw new DomainError(code);
    }
    const name = input.name.trim();
    nextPlayer = { ...nextPlayer, displayName: name, updatedAt };
    nextCharacter = { ...nextCharacter, name, updatedAt };
  }

  if (input.avatarId !== undefined) {
    if (!isAvatarId(input.avatarId)) {
      throw new DomainError('avatarRequired');
    }
    nextCharacter = { ...nextCharacter, avatarId: input.avatarId, updatedAt };
  }

  return { player: nextPlayer, character: nextCharacter };
}
