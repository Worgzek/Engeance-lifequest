import { create } from 'zustand';

import type {
  CampaignBattleRewards,
  CampaignBattleState,
  CampaignProgress,
} from '@/domain/types';

interface CampaignStore {
  progress: CampaignProgress | null;
  battle: CampaignBattleState | null;
  lastRewards: CampaignBattleRewards | null;
  setProgress: (progress: CampaignProgress | null) => void;
  setBattle: (battle: CampaignBattleState | null) => void;
  setLastRewards: (rewards: CampaignBattleRewards | null) => void;
}

export const useCampaignStore = create<CampaignStore>((set) => ({
  progress: null,
  battle: null,
  lastRewards: null,
  setProgress: (progress) => set({ progress }),
  setBattle: (battle) => set({ battle }),
  setLastRewards: (lastRewards) => set({ lastRewards }),
}));
