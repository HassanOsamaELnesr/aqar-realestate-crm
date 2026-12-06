import { Router } from 'express';
import { canSeeLead, computeStats } from '../shared/domain';
import { me } from '../middleware/auth';
import type { Deps } from './deps';

export function statsRoutes({ store, auth }: Deps): Router {
  const r = Router();
  r.use(auth);
  r.get('/dashboard', async (req, res) => {
    const user = me(req);
    const scope = user.role === 'agent' ? { agentId: user.id } : {};
    const [leads, viewings] = await Promise.all([store.listLeads(scope), store.listViewings(scope)]);
    res.json(
      computeStats(
        leads.filter((l) => canSeeLead(user, l)),
        viewings.filter((v) => canSeeLead(user, v)),
      ),
    );
  });
  return r;
}
