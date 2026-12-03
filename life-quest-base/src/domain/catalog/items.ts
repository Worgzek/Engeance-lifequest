import { z } from 'zod';

import { characterStatsSchema } from '@/domain/schemas';
import { EQUIPMENT_SLOTS, ITEM_RARITIES, type CharacterStats, type EquipmentSlot, type ItemRarity } from '@/domain/types';

/**
 * Fixed shop catalog. Display names live in the locale files.
 * Epic and legendary remain valid rarities; this catalog does not sell them.
 */
export interface EquipmentDefinition {
  id: string;
  slot: EquipmentSlot;
  rarity: ItemRarity;
  price: number;
  statBonuses: CharacterStats;
}

const definitionSchema = z.object({
  id: z.string().min(1),
  slot: z.enum(EQUIPMENT_SLOTS),
  rarity: z.enum(ITEM_RARITIES),
  price: z.number().int().positive(),
  statBonuses: characterStatsSchema,
});

const ZERO: CharacterStats = {
  strength: 0,
  vitality: 0,
  intelligence: 0,
  agility: 0,
  wisdom: 0,
};

function piece(
  id: string,
  slot: EquipmentSlot,
  rarity: ItemRarity,
  price: number,
  bonuses: Partial<CharacterStats>,
): EquipmentDefinition {
  return definitionSchema.parse({
    id,
    slot,
    rarity,
    price,
    statBonuses: { ...ZERO, ...bonuses },
  });
}

const CATALOG: readonly EquipmentDefinition[] = [
  piece('worn-blade', 'weapon', 'common', 45, { strength: 1 }),
  piece('hunting-bow', 'weapon', 'uncommon', 110, { agility: 2 }),
  piece('oak-staff', 'weapon', 'uncommon', 110, { intelligence: 1, wisdom: 1 }),
  piece('wayfarer-spear', 'weapon', 'rare', 200, { strength: 1, agility: 2, vitality: 1 }),
  piece('travel-cloak', 'armor', 'common', 45, { vitality: 1 }),
  piece('leather-jerkin', 'armor', 'uncommon', 110, { agility: 1, vitality: 1 }),
  piece('scholar-robe', 'armor', 'rare', 200, { intelligence: 2, wisdom: 1 }),
  piece('pathfinder-coat', 'armor', 'rare', 200, { agility: 1, vitality: 2 }),
  piece('copper-band', 'accessory', 'common', 45, { wisdom: 1 }),
  piece('focus-charm', 'accessory', 'uncommon', 110, { intelligence: 2 }),
  piece('swift-band', 'accessory', 'uncommon', 110, { agility: 1, wisdom: 1 }),
  piece('heartwood-locket', 'accessory', 'rare', 200, { vitality: 1, wisdom: 2, strength: 1 }),
];

export const EQUIPMENT_CATALOG: readonly EquipmentDefinition[] = CATALOG;

const BY_ID = new Map(EQUIPMENT_CATALOG.map((item) => [item.id, item]));

export function findCatalogItem(itemId: string): EquipmentDefinition | undefined {
  return BY_ID.get(itemId);
}

