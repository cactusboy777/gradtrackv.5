import { createClient, SupabaseClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(rawUrl: string | undefined): string {
  return (rawUrl ?? '')
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

export const SUPABASE_AUTH_STORAGE_KEY = 'gradtrack-supabase-auth';
const REMEMBER_PREF_KEY = 'gradtrack-remember-me';

function safeGet(storage: Storage | undefined, key: string): string | null {
  try {
    return storage ? storage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSet(storage: Storage | undefined, key: string, value: string): void {
  try {
    storage?.setItem(key, value);
  } catch {
    // Ignore storage quota / privacy-mode errors
  }
}

function safeRemove(storage: Storage | undefined, key: string): void {
  try {
    storage?.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function getLocalStorage(): Storage | undefined {
  return typeof window !== 'undefined' ? window.localStorage : undefined;
}

function getSessionStorage(): Storage | undefined {
  return typeof window !== 'undefined' ? window.sessionStorage : undefined;
}

export function getRememberMePreference(): boolean {
  return safeGet(getLocalStorage(), REMEMBER_PREF_KEY) !== '0';
}

export function setRememberMePreference(remember: boolean): void {
  safeSet(getLocalStorage(), REMEMBER_PREF_KEY, remember ? '1' : '0');
  const existing =
    safeGet(getLocalStorage(), SUPABASE_AUTH_STORAGE_KEY) ??
    safeGet(getSessionStorage(), SUPABASE_AUTH_STORAGE_KEY);
  if (remember) {
    if (existing) safeSet(getLocalStorage(), SUPABASE_AUTH_STORAGE_KEY, existing);
    safeRemove(getSessionStorage(), SUPABASE_AUTH_STORAGE_KEY);
  } else {
    if (existing) safeSet(getSessionStorage(), SUPABASE_AUTH_STORAGE_KEY, existing);
    safeRemove(getLocalStorage(), SUPABASE_AUTH_STORAGE_KEY);
  }
}

export function clearStoredAuthSession(): void {
  safeRemove(getLocalStorage(), SUPABASE_AUTH_STORAGE_KEY);
  safeRemove(getSessionStorage(), SUPABASE_AUTH_STORAGE_KEY);
}

export const rememberAwareStorage = {
  getItem(key: string): string | null {
    return (
      safeGet(getLocalStorage(), key) ??
      safeGet(getSessionStorage(), key)
    );
  },
  setItem(key: string, value: string): void {
    if (getRememberMePreference()) {
      safeSet(getLocalStorage(), key, value);
      safeRemove(getSessionStorage(), key);
    } else {
      safeSet(getSessionStorage(), key, value);
      safeRemove(getLocalStorage(), key);
    }
  },
  removeItem(key: string): void {
    safeRemove(getLocalStorage(), key);
    safeRemove(getSessionStorage(), key);
  },
};

const viteEnv = import.meta.env ?? {};
const supabaseUrl = normalizeSupabaseUrl(viteEnv.VITE_SUPABASE_URL);
const supabaseKey = (
  viteEnv.VITE_SUPABASE_PUBLISHABLE_KEY ||
  viteEnv.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://missing-supabase-url.supabase.co',
  supabaseKey || 'missing-supabase-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: SUPABASE_AUTH_STORAGE_KEY,
      storage: rememberAwareStorage,
    },
  }
);
