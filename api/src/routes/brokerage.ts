import { Router } from 'express';
import { requireRole } from '../middleware/auth';
import { brokeragePatchSchema } from '../schemas';
import type { Deps } from './deps';

export function brokerageRoutes({ store, auth }: Deps): Router {
  const r = Router();
  r.use(auth);
  r.get('/', async (_req, res) => {
    res.json(await store.getBrokerage());
  });
  r.put('/', requireRole('admin'), async (req, res) => {
    const patch = brokeragePatchSchema.parse(req.body);
    res.json(await store.updateBrokerage(patch));
  });
  return r;
}
