import { Router } from 'express';
import type { Viewing } from '../shared/models';
import { forbidden, notFound } from '../middleware/errors';
import { me } from '../middleware/auth';
import { viewingInputSchema, viewingPatchSchema } from '../schemas';
import { applyStage, canSeeViewing, loadVisibleLead, makeNote } from '../services/leads';
import { newId, nowIso, qs } from '../util';
import type { Deps } from './deps';

export function viewingRoutes({ store, auth }: Deps): Router {
  const r = Router();
  r.use(auth);

  r.get('/', async (req, res) => {
    const user = me(req);
    const q = req.query as Record<string, unknown>;
    const from = qs(q, 'from');
    const to = qs(q, 'to');
    const fromT = from ? Date.parse(from) : NaN;
    const toT = to ? Date.parse(to) : NaN;
    const viewings = (await store.listViewings(user.role === 'agent' ? { agentId: user.id } : {}))
      .filter((v) => canSeeViewing(user, v))
      .filter((v) => {
        const t = Date.parse(v.at);
        return (Number.isNaN(fromT) || t >= fromT) && (Number.isNaN(toT) || t < toT);
      })
      .sort((a, b) => a.at.localeCompare(b.at));
    res.json(viewings);
  });

  r.post('/', async (req, res) => {
    const user = me(req);
    const input = viewingInputSchema.parse(req.body);
    const lead = await loadVisibleLead(store, user, input.leadId);
    const listing = await store.getListing(input.listingId);
    if (!listing) throw notFound('Listing');

    const at = nowIso();
    const viewing: Viewing = {
      id: newId('v'),
      leadId: lead.id,
      listingId: listing.id,
      agentId: lead.agentId,
      at: new Date(input.at).toISOString(),
      durationMin: input.durationMin,
      status: 'scheduled',
      feedback: null,
    };
    if (lead.stage === 'new' || lead.stage === 'contacted') applyStage(lead, 'viewing', user.id, at);
    lead.notes.push(makeNote(user.id, 'viewing', `Viewing scheduled at ${listing.ref} on ${viewing.at}`, at));
    lead.listingId ??= listing.id;
    await store.saveLead(lead);
    res.status(201).json(await store.createViewing(viewing));
  });

  r.patch('/:id', async (req, res) => {
    const user = me(req);
    const patch = viewingPatchSchema.parse(req.body);
    const viewing = await store.getViewing(req.params['id'] as string);
    if (!viewing) throw notFound('Viewing');
    if (!canSeeViewing(user, viewing)) throw forbidden('This viewing belongs to another agent');
    const update = { ...patch, ...(patch.at ? { at: new Date(patch.at).toISOString() } : {}) };
    res.json(await store.updateViewing(viewing.id, update));
  });

  return r;
}
