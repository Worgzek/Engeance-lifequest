import { create } from 'zustand';

import type { Item, PlayerInventory } from '@/domain/types';

interface InventoryState {
  inventory: PlayerInventory | null;
  items: Item[];
  setInventory: (inventory: PlayerInventory, items: Item[]) => void;
}

export const useInventoryStore = create<InventoryState>((set) => ({
  inventory: null,
  items: [],
  setInventory: (inventory, items) => set({ inventory, items }),
}));
