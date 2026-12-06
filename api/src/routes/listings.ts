import { Router } from 'express';
import type { Request } from 'express';
import type { Listing } from '../shared/models';
import { notFound, unprocessable } from '../middleware/errors';
import { requireRole } from '../middleware/auth';
import { listingInputSchema, listingPatchSchema } from '../schemas';
import type { Store } from '../store';
import { matchesQuery, newId, nowIso, qs } from '../util';
import type { Deps } from './deps';

/** Applies the shared listing filters (?district&purpose&type&status&q). */
export function filterListings(listings: Listing[], query: Request['query']): Listing[] {
  const q = query as Record<string, unknown>;
  const district = qs(q, 'district');
  const purpose = qs(q, 'purpose');
  const type = qs(q, 'type');
  const status = qs(q, 'status');
  const text = qs(q, 'q');
  return listings
    .filter(
      (l) =>
        (!district || l.district === district) &&
        (!purpose || l.purpose === purpose) &&
        (!type || l.type === type) &&
        (!status || l.status === status) &&
        matchesQuery(text, l.title, l.titleAr, l.compound, l.compoundAr, l.ref),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function nextRef(store: Store): Promise<string> {
  const max = (await store.listListings()).reduce((m, l) => {
    const n = Number(/^AQ-(\d+)$/.exec(l.ref)?.[1] ?? 0);
    return Math.max(m, n);
  }, 1000);
  return `AQ-${max + 1}`;
}

async function assertAgent(store: Store, agentId: string): Promise<void> {
  const u = await store.getUser(agentId);
  if (!u) throw unprocessable('agentId must reference a team member', 'invalid_agent');
}

export function listingRoutes({ store, auth }: Deps): Router {
  const r = Router();
  r.use(auth);

  r.get('/', async (req, res) => {
    res.json(filterListings(await store.listListings(), req.query));
  });

  r.get('/:id', async (req, res) => {
    const listing = await store.getListing(req.params['id'] as string);
    if (!listing) throw notFound('Listing');
    res.json(listing);
  });

  r.post('/', requireRole('admin', 'manager'), async (req, res) => {
    const input = listingInputSchema.parse(req.body);
    await assertAgent(store, input.agentId);
    const listing: Listing = {
      ...input,
      id: newId('l'),
      ref: await nextRef(store),
      art: input.art ?? Math.floor(Math.random() * 10_000),
      createdAt: nowIso(),
    };
    res.status(201).json(await store.createListing(listing));
  });

  r.patch('/:id', requireRole('admin', 'manager'), async (req, res) => {
    const patch = listingPatchSchema.parse(req.body);
    if (patch.agentId) await assertAgent(store, patch.agentId);
    const updated = await store.updateListing(req.params['id'] as string, patch);
    if (!updated) throw notFound('Listing');
    res.json(updated);
  });

  r.delete('/:id', requireRole('admin'), async (req, res) => {
    if (!(await store.deleteListing(req.params['id'] as string))) throw notFound('Listing');
    res.status(204).end();
  });

  return r;
}
