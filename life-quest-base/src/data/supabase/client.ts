import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

import { PersistenceError } from '@/data/errors';

const DEFAULT_SUPABASE_URL = 'https://gnzpslrjtdqrktpdcwec.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImduenBzbHJqdGRxcmt0cGRjd2VjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwMjg5NzYsImV4cCI6MjExMTYwNDk3Nn0.DoJY8o8VhPzd0C6rUhBJ40_oqZRZLkD-KV1wFIVSd8k';

function readPublicEnv(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') {
    return fallback;
  }
  return trimmed;
}

const supabaseUrl = readPublicEnv(process.env.EXPO_PUBLIC_SUPABASE_URL, DEFAULT_SUPABASE_URL);
const supabaseAnonKey = readPublicEnv(
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  DEFAULT_SUPABASE_ANON_KEY,
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  global: {
    headers: {
      apikey: supabaseAnonKey,
    },
  },
});

export async function requireUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new PersistenceError('Not signed in.');
  }
  return user.id;
}

export function throwIfError(error: { message: string } | null, fallback: string): void {
  if (error) {
    throw new PersistenceError(error.message || fallback);
  }
}
