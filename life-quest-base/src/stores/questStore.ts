import { create } from 'zustand';

import type { Quest, QuestCompletion, QuestOccurrence } from '@/domain/types';

interface QuestState {
  quests: Quest[];
  occurrences: QuestOccurrence[];
  completions: QuestCompletion[];
  setLog: (quests: Quest[], occurrences: QuestOccurrence[], completions?: QuestCompletion[]) => void;
  replaceQuest: (quest: Quest) => void;
  removeQuest: (questId: string) => void;
  replaceOccurrence: (occurrence: QuestOccurrence) => void;
}

export const useQuestStore = create<QuestState>((set) => ({
  quests: [],
  occurrences: [],
  completions: [],
  setLog: (quests, occurrences, completions = []) => set({ quests, occurrences, completions }),
  replaceQuest: (quest) =>
    set((state) => {
      const exists = state.quests.some((item) => item.id === quest.id);
      return {
        quests: exists
          ? state.quests.map((item) => (item.id === quest.id ? quest : item))
          : [quest, ...state.quests],
      };
    }),
  removeQuest: (questId) =>
    set((state) => ({
      quests: state.quests.filter((quest) => quest.id !== questId),
      occurrences: state.occurrences.filter((occurrence) => occurrence.questId !== questId),
    })),
  replaceOccurrence: (occurrence) =>
    set((state) => {
      const exists = state.occurrences.some((item) => item.id === occurrence.id);
      return {
        occurrences: exists
          ? state.occurrences.map((item) => (item.id === occurrence.id ? occurrence : item))
          : [occurrence, ...state.occurrences],
      };
    }),
}));
