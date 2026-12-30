import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPABASE_AUTH_STORAGE_KEY,
  clearStoredAuthSession,
  getRememberMePreference,
  rememberAwareStorage,
  setRememberMePreference,
} from './supabaseClient';

function makeMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

test('Remember Me stores session in localStorage by default and sessionStorage when unchecked', () => {
  const local = makeMemoryStorage();
  const session = makeMemoryStorage();
  const originalWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: local,
    sessionStorage: session,
  };

  try {
    // Default (no stored preference) = remember me enabled
    assert.equal(getRememberMePreference(), true);
    rememberAwareStorage.setItem(SUPABASE_AUTH_STORAGE_KEY, 'session-1');
    assert.equal(local.getItem(SUPABASE_AUTH_STORAGE_KEY), 'session-1');
    assert.equal(session.getItem(SUPABASE_AUTH_STORAGE_KEY), null);

    // Unchecking Remember Me moves active token to sessionStorage
    setRememberMePreference(false);
    assert.equal(getRememberMePreference(), false);
    assert.equal(local.getItem(SUPABASE_AUTH_STORAGE_KEY), null);
    assert.equal(session.getItem(SUPABASE_AUTH_STORAGE_KEY), 'session-1');

    // Token refreshes keep writing only to sessionStorage, reads still work
    rememberAwareStorage.setItem(SUPABASE_AUTH_STORAGE_KEY, 'session-2');
    assert.equal(local.getItem(SUPABASE_AUTH_STORAGE_KEY), null);
    assert.equal(rememberAwareStorage.getItem(SUPABASE_AUTH_STORAGE_KEY), 'session-2');

    // Re-checking Remember Me moves token back to localStorage
    setRememberMePreference(true);
    assert.equal(getRememberMePreference(), true);
    assert.equal(local.getItem(SUPABASE_AUTH_STORAGE_KEY), 'session-2');
    assert.equal(session.getItem(SUPABASE_AUTH_STORAGE_KEY), null);

    rememberAwareStorage.removeItem(SUPABASE_AUTH_STORAGE_KEY);
    rememberAwareStorage.setItem(SUPABASE_AUTH_STORAGE_KEY, 'session-3');
    setRememberMePreference(false);
    clearStoredAuthSession();
    assert.equal(local.getItem(SUPABASE_AUTH_STORAGE_KEY), null);
    assert.equal(session.getItem(SUPABASE_AUTH_STORAGE_KEY), null);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window: unknown }).window = originalWindow;
    }
  }
});
