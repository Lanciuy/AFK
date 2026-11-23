// Adapter penyimpanan token sesi terenkripsi menggunakan expo-secure-store dan fallback Web

import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const CHUNK_SIZE = 1800;
const webMemoryFallback = new Map<string, string>();

// Pastikan nama key hanya berisi karakter aman untuk Android Keystore & iOS Keychain
function sanitizeKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9._-]/g, "_");
}

// Menghapus seluruh pecahan chunk lama dari SecureStore
async function clearNativeChunksAsync(safeKey: string): Promise<void> {
  const countRaw = await SecureStore.getItemAsync(`${safeKey}_chunks`);
  const chunkCount = countRaw ? Number(countRaw) : 0;

  if (Number.isFinite(chunkCount) && chunkCount > 0) {
    const deletions: Promise<void>[] = [];
    for (let i = 0; i < chunkCount; i += 1) {
      deletions.push(SecureStore.deleteItemAsync(`${safeKey}_chunk_${i}`));
    }
    await Promise.all(deletions);
  }

  await SecureStore.deleteItemAsync(`${safeKey}_chunks`);
  await SecureStore.deleteItemAsync(safeKey);
}

// Adapter penyimpanan kompatibel dengan antarmuka SupportedStorage Supabase
export const secureStorageAdapter = {
  // Membaca token sesi terenkripsi dari perangkat
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === "web") {
      try {
        if (typeof globalThis.localStorage !== "undefined") {
          return globalThis.localStorage.getItem(key);
        }
      } catch {
        return webMemoryFallback.get(key) ?? null;
      }
      return webMemoryFallback.get(key) ?? null;
    }

    const safeKey = sanitizeKey(key);
    const countRaw = await SecureStore.getItemAsync(`${safeKey}_chunks`);

    if (countRaw) {
      const chunkCount = Number(countRaw);
      if (!Number.isFinite(chunkCount) || chunkCount <= 0) {
        return null;
      }

      const chunks: string[] = [];
      for (let i = 0; i < chunkCount; i += 1) {
        const part = await SecureStore.getItemAsync(`${safeKey}_chunk_${i}`);
        if (part === null) {
          return null;
        }
        chunks.push(part);
      }
      return chunks.join("");
    }

    return SecureStore.getItemAsync(safeKey);
  },

  // Menyimpan token sesi terenkripsi dengan pemecahan chunk otomatis di native
  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === "web") {
      try {
        if (typeof globalThis.localStorage !== "undefined") {
          globalThis.localStorage.setItem(key, value);
          return;
        }
      } catch {
        webMemoryFallback.set(key, value);
        return;
      }
      webMemoryFallback.set(key, value);
      return;
    }

    const safeKey = sanitizeKey(key);
    await clearNativeChunksAsync(safeKey);

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(safeKey, value);
      return;
    }

    const totalChunks = Math.ceil(value.length / CHUNK_SIZE);
    const writes: Promise<void>[] = [];

    for (let i = 0; i < totalChunks; i += 1) {
      const slice = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      writes.push(SecureStore.setItemAsync(`${safeKey}_chunk_${i}`, slice));
    }

    await Promise.all(writes);
    await SecureStore.setItemAsync(`${safeKey}_chunks`, String(totalChunks));
  },

  // Menghapus token sesi dari perangkat saat user melakukan Sign Out
  async removeItem(key: string): Promise<void> {
    if (Platform.OS === "web") {
      try {
        if (typeof globalThis.localStorage !== "undefined") {
          globalThis.localStorage.removeItem(key);
          return;
        }
      } catch {
        webMemoryFallback.delete(key);
        return;
      }
      webMemoryFallback.delete(key);
      return;
    }

    const safeKey = sanitizeKey(key);
    await clearNativeChunksAsync(safeKey);
  },
};
