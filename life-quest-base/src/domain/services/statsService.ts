import { findCharacterClass } from '@/domain/catalog/classes';
import { findCatalogItem } from '@/domain/catalog/items';
import { BASE_STAT_VALUE, CLASS_PRIMARY_STAT_BONUS } from '@/domain/rules';
import { skillTreeStatBonus } from '@/domain/services/skillService';
import type {
  Character,
  CharacterSkill,
  CharacterStats,
  Item,
  PlayerInventory,
  StatKey,
} from '@/domain/types';
import { STAT_KEYS } from '@/domain/types';

export function createBaseStats(): CharacterStats {
  return {
    strength: BASE_STAT_VALUE,
    vitality: BASE_STAT_VALUE,
    intelligence: BASE_STAT_VALUE,
    agility: BASE_STAT_VALUE,
    wisdom: BASE_STAT_VALUE,
  };
}

function catalogAsItem(itemId: string): Item | undefined {
  const defined = findCatalogItem(itemId);
  if (!defined) {
    return undefined;
  }
  return {
    id: defined.id,
    name: defined.id,
    description: '',
    rarity: defined.rarity,
    slot: defined.slot,
    statBonuses: defined.statBonuses,
    goldValue: defined.price,
  };
}

export function equippedItems(
  inventory: PlayerInventory,
  items: readonly Item[],
): Item[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const ids = [
    inventory.equipment.weaponItemId,
    inventory.equipment.armorItemId,
    inventory.equipment.accessoryItemId,
  ];
  const seen = new Set<string>();
  const equipped: Item[] = [];

  for (const id of ids) {
    if (!id || seen.has(id)) {
      continue;
    }
    seen.add(id);
    const item = catalogAsItem(id) ?? byId.get(id);
    if (item) {
      equipped.push(item);
    }
  }

  return equipped;
}

/** The class bonus for one attribute. It is computed, never stored. */
export function classStatBonus(classId: Character['classId'], stat: StatKey): number {
  const characterClass = findCharacterClass(classId);
  if (!characterClass?.primaryStats.includes(stat)) {
    return 0;
  }
  return CLASS_PRIMARY_STAT_BONUS;
}

export interface AttributeBreakdown {
  base: number;
  grown: number;
  classBonus: number;
  equipment: number;
  skills: number;
  effective: number;
}

/** Sum of one attribute across the equipped items. A repeated item id is counted once by `equippedItems`. */
export function equipmentStatBonus(equipped: readonly Item[], stat: StatKey): number {
  let total = 0;
  for (const item of equipped) {
    total += item.statBonuses[stat];
  }
  return total;
}

/**
 * Base is the starting attribute. Grown is the stored value above that base.
 * Class, equipment, and skill-tree stats are derived and never stored.
 */
export function attributeBreakdown(
  character: Character,
  equipped: readonly Item[],
  stat: StatKey,
  unlockedSkills: readonly CharacterSkill[] = [],
): AttributeBreakdown {
  const base = BASE_STAT_VALUE;
  const grown = character.stats[stat] - base;
  const classBonus = classStatBonus(character.classId, stat);
  const equipment = equipmentStatBonus(equipped, stat);
  const skills = skillTreeStatBonus(unlockedSkills, stat);
  return {
    base,
    grown,
    classBonus,
    equipment,
    skills,
    effective: character.stats[stat] + classBonus + equipment + skills,
  };
}

/**
 * Effective attributes are stored attributes plus class, gear, and skill-tree
 * stat nodes. Those bonuses are not written back onto the character.
 */
export function getEffectiveStats(
  character: Character,
  equipped: readonly Item[],
  unlockedSkills: readonly CharacterSkill[] = [],
): CharacterStats {
  const totals = createBaseStats();
  for (const key of STAT_KEYS) {
    totals[key] = attributeBreakdown(character, equipped, key, unlockedSkills).effective;
  }
  return totals;
}
