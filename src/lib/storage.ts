import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Small key/value wrapper around expo-secure-store on native. On web
 * (where SecureStore is unavailable) it falls back to localStorage, and
 * finally to an in-memory map so the app never crashes during SSR/tests.
 */
const memory = new Map<string, string>();

function webGet(key: string): string | null {
  try {
    return globalThis?.localStorage?.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function webSet(key: string, value: string) {
  try {
    globalThis?.localStorage?.setItem(key, value);
  } catch {
    memory.set(key, value);
  }
}

function webDelete(key: string) {
  try {
    globalThis?.localStorage?.removeItem(key);
  } catch {
    memory.delete(key);
  }
}

export const storage = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return webGet(key);
    return SecureStore.getItemAsync(key);
  },

  async set(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') return webSet(key, value);
    await SecureStore.setItemAsync(key, value);
  },

  async remove(key: string): Promise<void> {
    if (Platform.OS === 'web') return webDelete(key);
    await SecureStore.deleteItemAsync(key);
  },
};

export const StorageKeys = {
  accessToken: 'fixxer.accessToken',
  refreshToken: 'fixxer.refreshToken',
  user: 'fixxer.user',
  jobSheetDraft: (jobId: string) => `fixxer.jobSheetDraft.${jobId}`,
} as const;
