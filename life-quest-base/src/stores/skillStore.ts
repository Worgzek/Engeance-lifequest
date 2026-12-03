import { create } from 'zustand';

import type { CharacterSkill } from '@/domain/types';

interface SkillStore {
  skills: CharacterSkill[];
  equippedActiveIds: string[];
  setSkills: (skills: CharacterSkill[]) => void;
  setEquippedActiveIds: (ids: string[]) => void;
}

export const useSkillStore = create<SkillStore>((set) => ({
  skills: [],
  equippedActiveIds: [],
  setSkills: (skills) => set({ skills }),
  setEquippedActiveIds: (equippedActiveIds) => set({ equippedActiveIds }),
}));

interface SkillNoticeStore {
  skillIds: string[];
  show: (skillIds: string[]) => void;
  dismiss: () => void;
}

export const useSkillNoticeStore = create<SkillNoticeStore>((set) => ({
  skillIds: [],
  show: (skillIds) => set({ skillIds }),
  dismiss: () => set({ skillIds: [] }),
}));
