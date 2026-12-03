import { create } from 'zustand';

import type { UnlockedAchievement } from '@/domain/types';

interface ProgressState {
  unlocked: UnlockedAchievement[];
  setUnlocked: (unlocked: UnlockedAchievement[]) => void;
  addUnlocked: (entries: readonly UnlockedAchievement[]) => void;
}

export const useProgressStore = create<ProgressState>((set) => ({
  unlocked: [],
  setUnlocked: (unlocked) => set({ unlocked }),
  addUnlocked: (entries) =>
    set((state) => ({
      unlocked: [...state.unlocked, ...entries],
    })),
}));
