import { create } from 'zustand';

import type {
  CampaignBattleRewards,
  CampaignBattleState,
  CampaignBattleSummary,
  CampaignProgress,
} from '@/domain/types';

interface CampaignStore {
  progress: CampaignProgress | null;
  battle: CampaignBattleState | null;
  lastRewards: CampaignBattleRewards | null;
  summary: CampaignBattleSummary | null;
  actionInFlight: boolean;
  demoUnlockedFragments: readonly number[];
  setProgress: (progress: CampaignProgress | null) => void;
  setBattle: (battle: CampaignBattleState | null) => void;
  beginAction: () => boolean;
  endAction: () => void;
  setSummary: (summary: CampaignBattleSummary) => void;
  publishBattle: (battle: CampaignBattleState | null, summary: CampaignBattleSummary | null, progress?: CampaignProgress) => void;
  unlockDemoFragment: (chapterIndex: number) => void;
}

export const useCampaignStore = create<CampaignStore>((set, get) => ({
  progress: null,
  battle: null,
  lastRewards: null,
  summary: null,
  actionInFlight: false,
  demoUnlockedFragments: [],
  setProgress: (progress) => set((state) => {
    const owner = state.battle?.playerId ?? state.summary?.playerId;
    if (owner && owner !== progress?.playerId) {
      return { progress, battle: null, summary: null, lastRewards: null, demoUnlockedFragments: [] };
    }
    return { progress };
  }),
  setBattle: (battle) => set({ battle }),
  beginAction: () => {
    if (get().actionInFlight) return false;
    set({ actionInFlight: true });
    return true;
  },
  endAction: () => set({ actionInFlight: false }),
  setSummary: (summary) => set({ summary }),
  publishBattle: (battle, summary, progress) => set((state) => ({
    battle,
    summary,
    progress: progress ?? state.progress,
    lastRewards: summary?.rewards ?? null,
  })),
  unlockDemoFragment: (chapterIndex) => set((state) => (
    state.demoUnlockedFragments.includes(chapterIndex)
      ? state
      : { demoUnlockedFragments: [...state.demoUnlockedFragments, chapterIndex] }
  )),
}));
