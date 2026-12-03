import { create } from 'zustand';

interface SessionState {
  needsOnboarding: boolean;
  setNeedsOnboarding: (needsOnboarding: boolean) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  needsOnboarding: true,
  setNeedsOnboarding: (needsOnboarding) => set({ needsOnboarding }),
}));
