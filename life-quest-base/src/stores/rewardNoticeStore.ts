import { create } from 'zustand';

import type { QuestRewardNotice } from '@/domain/services/rewardNotice';

interface RewardNoticeState {
  notice: QuestRewardNotice | null;
  show: (notice: QuestRewardNotice) => void;
  dismiss: () => void;
}

export const useRewardNoticeStore = create<RewardNoticeState>((set) => ({
  notice: null,
  show: (notice) => set({ notice }),
  dismiss: () => set({ notice: null }),
}));
