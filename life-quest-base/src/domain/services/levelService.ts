import { DomainError } from '@/domain/errors';
import {
  LEVEL_EXPERIENCE_BASE,
  LEVEL_EXPERIENCE_EXPONENT,
  MAX_LEVELS_PER_GRANT,
  SKILL_POINTS_PER_LEVEL,
  STAT_POINTS_PER_LEVEL,
} from '@/domain/rules';
import type { Character } from '@/domain/types';

export interface ExperienceProgress {
  level: number;
  experience: number;
  unspentStatPoints: number;
  unspentSkillPoints: number;
  levelsGained: number;
}

export function experienceToAdvance(level: number): number {
  if (!Number.isInteger(level) || level < 1) {
    throw new DomainError('Level must be an integer of at least 1.');
  }
  return Math.round(LEVEL_EXPERIENCE_BASE * level ** LEVEL_EXPERIENCE_EXPONENT);
}

export function applyExperience(
  character: Pick<Character, 'level' | 'experience' | 'unspentStatPoints' | 'unspentSkillPoints'>,
  amount: number,
): ExperienceProgress {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new DomainError('Experience must be a non-negative integer.');
  }

  let level = character.level;
  let experience = character.experience + amount;
  let unspentStatPoints = character.unspentStatPoints;
  let unspentSkillPoints = character.unspentSkillPoints;
  let levelsGained = 0;

  while (experience >= experienceToAdvance(level)) {
    experience -= experienceToAdvance(level);
    level += 1;
    unspentStatPoints += STAT_POINTS_PER_LEVEL;
    unspentSkillPoints += SKILL_POINTS_PER_LEVEL;
    levelsGained += 1;

    if (levelsGained > MAX_LEVELS_PER_GRANT) {
      throw new DomainError('Experience gain exceeded the level-up safety limit.');
    }
  }

  return { level, experience, unspentStatPoints, unspentSkillPoints, levelsGained };
}
