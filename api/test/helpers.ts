import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app';
import { loadConfig } from '../src/config';
import { MemoryStore, seedStore } from '../src/store';

export const NOW = Date.now();

export async function setup(): Promise<{ app: Express; store: MemoryStore }> {
  const store = new MemoryStore();
  await seedStore(store, NOW, 4);
  const config = loadConfig({ NODE_ENV: 'test', JWT_SECRET: 'test-secret' });
  const app = createApp(store, { config, rateLimits: { auth: 1000, public: 1000 } });
  return { app, store };
}

export async function login(app: Express, email: string, password = 'demo1234'): Promise<string> {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status}`);
  return (res.body as { token: string }).token;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
