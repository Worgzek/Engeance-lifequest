import { findSkill, SKILLS } from '@/domain/catalog/skills';
import { DomainError } from '@/domain/errors';
import { MAX_EQUIPPED_ACTIVE_SKILLS, SKILL_MAX_LEVEL } from '@/domain/rules';
import type {
  Character,
  CharacterSkill,
  Skill,
  SkillCategory,
  StatKey,
  StoredClassId,
} from '@/domain/types';
import { CHARACTER_CLASS_IDS, STAT_KEYS } from '@/domain/types';

export const TREE_SKILL_CATEGORIES: readonly Exclude<SkillCategory, 'adventure'>[] = [
  'passive',
  'active',
  'stat',
];

export function skillsForClass(classId: StoredClassId | null): Skill[] {
  if (!classId || !(CHARACTER_CLASS_IDS as readonly string[]).includes(classId)) {
    return [];
  }
  return SKILLS.filter((skill) => skill.classId === classId);
}

export function skillsForClassCategory(
  classId: StoredClassId | null,
  category: SkillCategory,
): Skill[] {
  return skillsForClass(classId)
    .filter((skill) => skill.category === category)
    .sort((a, b) => a.gridY - b.gridY || a.gridX - b.gridX);
}

/** Passive, active, and stat nodes for the branching tree UI. */
export function skillsForTree(classId: StoredClassId | null): Skill[] {
  return skillsForClass(classId)
    .filter((skill) => skill.category !== 'adventure')
    .sort((a, b) => a.gridY - b.gridY || a.gridX - b.gridX);
}

export function ownedSkill(
  unlocked: readonly CharacterSkill[],
  skillId: string,
): CharacterSkill | null {
  return unlocked.find((row) => row.skillId === skillId) ?? null;
}

/**
 * Adventure skills unlock by character level. They are never bought with skill points.
 */
export function planAdventureUnlocks(
  character: Pick<Character, 'id' | 'classId' | 'level'>,
  unlocked: readonly CharacterSkill[],
  unlockedAt: string,
): CharacterSkill[] {
  const owned = new Set(unlocked.map((row) => row.skillId));
  return skillsForClassCategory(character.classId, 'adventure')
    .filter(
      (skill) =>
        skill.requiredLevel !== null &&
        character.level >= skill.requiredLevel &&
        !owned.has(skill.id),
    )
    .map((skill) => ({
      characterId: character.id,
      skillId: skill.id,
      level: 1,
      unlockedAt,
    }));
}

export function canRaiseSkill(
  character: Pick<Character, 'classId' | 'unspentSkillPoints'>,
  unlocked: readonly CharacterSkill[],
  skillId: string,
): boolean {
  const skill = findSkill(skillId);
  if (!skill || character.classId !== skill.classId) {
    return false;
  }
  if (skill.category === 'adventure') {
    return false;
  }
  if (character.unspentSkillPoints < 1) {
    return false;
  }
  if (skill.requiresSkillId) {
    const prereq = ownedSkill(unlocked, skill.requiresSkillId);
    if (!prereq || prereq.level < 1) {
      return false;
    }
  }
  const current = ownedSkill(unlocked, skillId);
  const nextLevel = (current?.level ?? 0) + 1;
  return nextLevel <= Math.min(skill.maxLevel, SKILL_MAX_LEVEL);
}

/**
 * Spend one skill point to unlock or raise a tree skill (max per node).
 */
export function raiseSkillRank(
  character: Character,
  unlocked: readonly CharacterSkill[],
  skillId: string,
  updatedAt: string,
): { character: Character; skills: CharacterSkill[] } {
  if (!canRaiseSkill(character, unlocked, skillId)) {
    throw new DomainError('skill_raise_blocked');
  }
  const skill = findSkill(skillId)!;
  const current = ownedSkill(unlocked, skillId);
  const nextLevel = (current?.level ?? 0) + 1;
  const nextRow: CharacterSkill = current
    ? { ...current, level: nextLevel }
    : { characterId: character.id, skillId: skill.id, level: 1, unlockedAt: updatedAt };
  const skills = current
    ? unlocked.map((row) => (row.skillId === skillId ? nextRow : row))
    : [...unlocked, nextRow];
  return {
    character: {
      ...character,
      unspentSkillPoints: character.unspentSkillPoints - 1,
      updatedAt,
    },
    skills,
  };
}

export function equipActiveSkill(
  unlocked: readonly CharacterSkill[],
  equippedIds: readonly string[],
  skillId: string,
): string[] {
  const owned = ownedSkill(unlocked, skillId);
  const skill = findSkill(skillId);
  if (!owned || !skill || skill.category !== 'active') {
    throw new DomainError('skill_equip_invalid');
  }
  if (equippedIds.includes(skillId)) {
    return [...equippedIds];
  }
  if (equippedIds.length >= MAX_EQUIPPED_ACTIVE_SKILLS) {
    throw new DomainError('skill_equip_full');
  }
  return [...equippedIds, skillId];
}

export function unequipActiveSkill(equippedIds: readonly string[], skillId: string): string[] {
  return equippedIds.filter((id) => id !== skillId);
}

export function skillTreeStatBonus(
  unlocked: readonly CharacterSkill[],
  stat: StatKey,
): number {
  let total = 0;
  for (const row of unlocked) {
    const skill = findSkill(row.skillId);
    if (!skill || skill.category !== 'stat' || skill.statKey !== stat) {
      continue;
    }
    total += row.level * skill.statPerRank;
  }
  return total;
}

export function allSkillTreeStatBonuses(
  unlocked: readonly CharacterSkill[],
): Record<StatKey, number> {
  const totals = Object.fromEntries(STAT_KEYS.map((key) => [key, 0])) as Record<StatKey, number>;
  for (const key of STAT_KEYS) {
    totals[key] = skillTreeStatBonus(unlocked, key);
  }
  return totals;
}

export function adventureBonus(unlocked: readonly CharacterSkill[]): {
  runChanceBonus: number;
  victoryGoldBonus: number;
  defenseBonus: number;
} {
  let runChanceBonus = 0;
  let victoryGoldBonus = 0;
  let defenseBonus = 0;
  for (const row of unlocked) {
    const skill = findSkill(row.skillId);
    if (!skill || skill.category !== 'adventure') {
      continue;
    }
    if (['iron_march', 'quiet_step', 'trailblaze', 'scholar_path'].includes(skill.id)) {
      runChanceBonus += 0.02;
    }
    if (['war_trophy', 'purse_cut', 'forage', 'relic_sense'].includes(skill.id)) {
      victoryGoldBonus += 1;
    }
    if (['steadfast', 'night_eye', 'wind_read', 'calm_focus'].includes(skill.id)) {
      defenseBonus += 1;
    }
  }
  return { runChanceBonus, victoryGoldBonus, defenseBonus };
}
