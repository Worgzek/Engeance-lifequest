import { create } from 'zustand';

export interface LevelUpNotice {
  level: number;
  levelsGained: number;
  pointsEarned: number;
}

interface LevelUpState {
  notice: LevelUpNotice | null;
  show: (notice: LevelUpNotice) => void;
  dismiss: () => void;
}

export const useLevelUpStore = create<LevelUpState>((set) => ({
  notice: null,
  show: (notice) => set({ notice }),
  dismiss: () => set({ notice: null }),
}));
