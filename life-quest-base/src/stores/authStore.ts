import type { Session, User } from '@supabase/supabase-js';
import { create } from 'zustand';

import { supabase } from '@/data/supabase/client';
import { resetBootstrap } from '@/game/bootstrap';

interface AuthState {
  ready: boolean;
  session: Session | null;
  user: User | null;
  setSession: (session: Session | null) => void;
  markReady: () => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  ready: false,
  session: null,
  user: null,
  setSession: (session) => {
    if (get().user?.id !== session?.user.id) resetBootstrap();
    set({
      session,
      user: session?.user ?? null,
    });
  },
  markReady: () => set({ ready: true }),
  signOut: async () => {
    await supabase.auth.signOut();
    resetBootstrap();
    set({ session: null, user: null });
  },
}));

export async function initAuthListener(): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  useAuthStore.getState().setSession(session);
  useAuthStore.getState().markReady();

  supabase.auth.onAuthStateChange((_event, nextSession) => {
    useAuthStore.getState().setSession(nextSession);
  });
}
