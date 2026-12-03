import { create } from 'zustand';

import type { Character, Player } from '@/domain/types';

interface PlayerState {
  player: Player | null;
  character: Character | null;
  setProfile: (player: Player, character: Character) => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  player: null,
  character: null,
  setProfile: (player, character) => set({ player, character }),
}));
