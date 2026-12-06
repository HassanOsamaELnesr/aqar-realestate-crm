import bcrypt from 'bcryptjs';
import { buildSeed } from '../shared/seed';
import { MemoryStore } from './memory-store';
import { MongoStore } from './mongo-store';
import type { Store } from './store';

export { MemoryStore } from './memory-store';
export { MongoStore } from './mongo-store';
export type { Store, SeedInput, OwnerFilter } from './store';

export const BCRYPT_ROUNDS = 10;

/** MemoryStore when no MONGODB_URI is configured, MongoStore otherwise. */
export async function createStore(mongoUri: string): Promise<Store> {
  return mongoUri ? MongoStore.connect(mongoUri) : new MemoryStore();
}

/** Fills the store with the deterministic demo data (passwords bcrypt-hashed). */
export async function seedStore(store: Store, now = Date.now(), rounds = BCRYPT_ROUNDS): Promise<void> {
  const data = buildSeed(now);
  const cache = new Map<string, string>();
  const passwordHashes: Record<string, string> = {};
  for (const user of data.users) {
    const plain = data.passwords[user.email];
    if (!plain) continue;
    let hash = cache.get(plain);
    if (!hash) {
      hash = await bcrypt.hash(plain, rounds);
      cache.set(plain, hash);
    }
    passwordHashes[user.id] = hash;
  }
  await store.seed({
    brokerage: data.brokerage,
    users: data.users,
    passwordHashes,
    listings: data.listings,
    leads: data.leads,
    viewings: data.viewings,
  });
}

/** Seeds only when the store has no users yet. Returns true when it seeded. */
export async function seedIfEmpty(store: Store, now = Date.now()): Promise<boolean> {
  if (!(await store.isEmpty())) return false;
  await seedStore(store, now);
  return true;
}
