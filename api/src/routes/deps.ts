import type { RequestHandler } from 'express';
import type { TokenSigner } from '../middleware/auth';
import type { Store } from '../store';

export interface Deps {
  store: Store;
  tokens: TokenSigner;
  auth: RequestHandler;
  authLimiter: RequestHandler;
  publicLimiter: RequestHandler;
}
