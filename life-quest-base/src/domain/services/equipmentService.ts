import { findCatalogItem } from '@/domain/catalog/items';
import { DomainError } from '@/domain/errors';
import {
  EQUIPMENT_SLOTS,
  type Equipment,
  type EquipmentSlot,
  type InventoryEntry,
  type Player,
  type PlayerInventory,
} from '@/domain/types';

const SLOT_FIELD = {
  weapon: 'weaponItemId',
  armor: 'armorItemId',
  accessory: 'accessoryItemId',
} as const satisfies Record<EquipmentSlot, keyof Equipment>;

export function equippedItemId(equipment: Equipment, slot: EquipmentSlot): string | null {
  return equipment[SLOT_FIELD[slot]];
}

export function ownsItem(inventory: PlayerInventory, itemId: string): boolean {
  return inventory.entries.some((entry) => entry.itemId === itemId && entry.quantity >= 1);
}

export interface PurchaseResult {
  player: Player;
  inventory: PlayerInventory;
  entry: InventoryEntry;
}

/**
 * Buy one catalog item. Gold on hand drops by the catalog price.
 * Lifetime gold earned stays as it was. The item is not equipped.
 */
export function purchaseItemRecord(input: {
  player: Player;
  inventory: PlayerInventory;
  itemId: string;
  entryId: string;
  purchasedAt: string;
}): PurchaseResult {
  const item = findCatalogItem(input.itemId);
  if (!item) {
    throw new DomainError('item_unknown');
  }
  if (ownsItem(input.inventory, item.id)) {
    throw new DomainError('already_owned');
  }
  if (input.player.gold < item.price) {
    throw new DomainError('gold_short');
  }

  const entry: InventoryEntry = {
    id: input.entryId,
    playerId: input.player.id,
    itemId: item.id,
    quantity: 1,
    acquiredAt: input.purchasedAt,
  };
  const player: Player = {
    ...input.player,
    gold: input.player.gold - item.price,
    updatedAt: input.purchasedAt,
  };

  return {
    player,
    entry,
    inventory: {
      ...input.inventory,
      entries: [entry, ...input.inventory.entries],
    },
  };
}

export interface EquipResult {
  inventory: PlayerInventory;
  itemId: string;
  replacedItemId: string | null;
}

/**
 * Equip an owned item into its catalog slot.
 * A different item already in that slot stays owned and leaves the slot.
 */
export function equipItemRecord(
  inventory: PlayerInventory,
  itemId: string,
  slot?: EquipmentSlot,
): EquipResult {
  const item = findCatalogItem(itemId);
  if (!item) {
    throw new DomainError('item_unknown');
  }
  if (slot !== undefined && slot !== item.slot) {
    throw new DomainError('slot_mismatch');
  }
  if (!ownsItem(inventory, item.id)) {
    throw new DomainError('not_owned');
  }

  for (const other of EQUIPMENT_SLOTS) {
    if (other !== item.slot && equippedItemId(inventory.equipment, other) === item.id) {
      throw new DomainError('slot_mismatch');
    }
  }

  const field = SLOT_FIELD[item.slot];
  const current = inventory.equipment[field];
  if (current === item.id) {
    throw new DomainError('already_equipped');
  }

  return {
    itemId: item.id,
    replacedItemId: current,
    inventory: {
      ...inventory,
      equipment: { ...inventory.equipment, [field]: item.id },
    },
  };
}

export interface UnequipResult {
  inventory: PlayerInventory;
  itemId: string;
}

/** Clear one slot. The item stays in inventory. */
export function unequipItemRecord(inventory: PlayerInventory, slot: EquipmentSlot): UnequipResult {
  if (!(EQUIPMENT_SLOTS as readonly string[]).includes(slot)) {
    throw new DomainError('slot_invalid');
  }
  const itemId = equippedItemId(inventory.equipment, slot);
  if (!itemId) {
    throw new DomainError('nothing_equipped');
  }

  return {
    itemId,
    inventory: {
      ...inventory,
      equipment: { ...inventory.equipment, [SLOT_FIELD[slot]]: null },
    },
  };
}
