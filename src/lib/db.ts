import type { AppSettings, Friend } from '../types/birthday';
import { buildSeedFriends, DEFAULT_SETTINGS } from '../data/seedFriends';

const DB_NAME = 'lumina-birthdays-db';
const DB_VERSION = 1;
const STORE_FRIENDS = 'friends';
const STORE_META = 'meta';
const LS_FRIENDS_KEY = 'lumina_friends_fallback_v1';
const LS_SETTINGS_KEY = 'lumina_settings_fallback_v1';

let dbPromise: Promise<IDBDatabase> | null = null;

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_FRIENDS)) {
        const store = db.createObjectStore(STORE_FRIENDS, { keyPath: 'id' });
        store.createIndex('by_name', 'name', { unique: false });
        store.createIndex('by_category', 'category', { unique: false });
        store.createIndex('by_dob', 'dob', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function readLocalFallback<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeLocalFallback(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors on fallback storage
  }
}

export async function loadInitialData(): Promise<{ friends: Friend[]; settings: AppSettings }> {
  if (!isIndexedDbAvailable()) {
    const storedFriends = readLocalFallback<Friend[]>(LS_FRIENDS_KEY);
    const storedSettings = readLocalFallback<AppSettings>(LS_SETTINGS_KEY);
    if (storedFriends) {
      return { friends: storedFriends, settings: { ...DEFAULT_SETTINGS, ...storedSettings } };
    }
    const seeded = buildSeedFriends();
    writeLocalFallback(LS_FRIENDS_KEY, seeded);
    writeLocalFallback(LS_SETTINGS_KEY, DEFAULT_SETTINGS);
    return { friends: seeded, settings: DEFAULT_SETTINGS };
  }

  try {
    const db = await openDatabase();
    const tx = db.transaction([STORE_FRIENDS, STORE_META], 'readonly');
    const friendsReq = tx.objectStore(STORE_FRIENDS).getAll();
    const initializedReq = tx.objectStore(STORE_META).get('initialized');
    const settingsReq = tx.objectStore(STORE_META).get('settings');

    const [friends, initializedRecord, settingsRecord] = await Promise.all([
      new Promise<Friend[]>((res, rej) => {
        friendsReq.onsuccess = () => res(friendsReq.result as Friend[]);
        friendsReq.onerror = () => rej(friendsReq.error);
      }),
      new Promise<{ key: string; value: boolean } | undefined>((res, rej) => {
        initializedReq.onsuccess = () => res(initializedReq.result);
        initializedReq.onerror = () => rej(initializedReq.error);
      }),
      new Promise<{ key: string; value: AppSettings } | undefined>((res, rej) => {
        settingsReq.onsuccess = () => res(settingsReq.result);
        settingsReq.onerror = () => rej(settingsReq.error);
      }),
    ]);

    if (!initializedRecord?.value) {
      const seeded = buildSeedFriends();
      await saveAllFriends(seeded, true);
      await saveSettings(DEFAULT_SETTINGS);
      return { friends: seeded, settings: DEFAULT_SETTINGS };
    }

    return {
      friends,
      settings: { ...DEFAULT_SETTINGS, ...(settingsRecord?.value ?? {}) },
    };
  } catch {
    const seeded = buildSeedFriends();
    return { friends: seeded, settings: DEFAULT_SETTINGS };
  }
}

export async function saveFriend(friend: Friend): Promise<void> {
  if (!isIndexedDbAvailable()) {
    const current = readLocalFallback<Friend[]>(LS_FRIENDS_KEY) ?? [];
    const next = [...current.filter((f) => f.id !== friend.id), friend];
    writeLocalFallback(LS_FRIENDS_KEY, next);
    return;
  }
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FRIENDS, 'readwrite');
    tx.objectStore(STORE_FRIENDS).put(friend);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveFriendsBatch(friends: Friend[]): Promise<void> {
  if (!isIndexedDbAvailable()) {
    const current = readLocalFallback<Friend[]>(LS_FRIENDS_KEY) ?? [];
    const map = new Map(current.map((f) => [f.id, f]));
    for (const f of friends) map.set(f.id, f);
    writeLocalFallback(LS_FRIENDS_KEY, Array.from(map.values()));
    return;
  }
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FRIENDS, 'readwrite');
    const store = tx.objectStore(STORE_FRIENDS);
    for (const f of friends) store.put(f);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveAllFriends(friends: Friend[], markInitialized = true): Promise<void> {
  if (!isIndexedDbAvailable()) {
    writeLocalFallback(LS_FRIENDS_KEY, friends);
    return;
  }
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_FRIENDS, STORE_META], 'readwrite');
    const store = tx.objectStore(STORE_FRIENDS);
    store.clear();
    for (const f of friends) store.put(f);
    if (markInitialized) {
      tx.objectStore(STORE_META).put({ key: 'initialized', value: true });
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteFriendById(id: string): Promise<void> {
  if (!isIndexedDbAvailable()) {
    const current = readLocalFallback<Friend[]>(LS_FRIENDS_KEY) ?? [];
    writeLocalFallback(
      LS_FRIENDS_KEY,
      current.filter((f) => f.id !== id)
    );
    return;
  }
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FRIENDS, 'readwrite');
    tx.objectStore(STORE_FRIENDS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  if (!isIndexedDbAvailable()) {
    writeLocalFallback(LS_SETTINGS_KEY, settings);
    return;
  }
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({ key: 'settings', value: settings });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
