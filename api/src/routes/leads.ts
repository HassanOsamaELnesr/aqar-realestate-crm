import { Router } from 'express';
import { canReassign, canSeeLead } from '../shared/domain';
import type { Lead, LeadNote } from '../shared/models';
import { forbidden, notFound } from '../middleware/errors';
import { me, requireRole } from '../middleware/auth';
import { leadInputSchema, leadPatchSchema, noteSchema } from '../schemas';
import { applyStage, loadVisibleLead, makeNote, requireActiveUser, requirePhone, routeLead } from '../services/leads';
import { matchesQuery, newId, nowIso, qs } from '../util';
import type { Deps } from './deps';

const roundTo = (n: number, step: number) => Math.round(n / step) * step;

export function leadRoutes({ store, auth }: Deps): Router {
  const r = Router();
  r.use(auth);

  r.get('/', async (req, res) => {
    const user = me(req);
    const q = req.query as Record<string, unknown>;
    const stage = qs(q, 'stage');
    const source = qs(q, 'source');
    const agentId = qs(q, 'agentId');
    const text = qs(q, 'q');
    const leads = (await store.listLeads(user.role === 'agent' ? { agentId: user.id } : {}))
      .filter((l) => canSeeLead(user, l))
      .filter(
        (l) =>
          (!stage || l.stage === stage) &&
          (!source || l.source === source) &&
          (!agentId || l.agentId === agentId) &&
          matchesQuery(text, l.name, l.phone, l.email),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json(leads);
  });

  r.get('/:id', async (req, res) => {
    res.json(await loadVisibleLead(store, me(req), req.params['id'] as string));
  });

  r.post('/', async (req, res) => {
    const user = me(req);
    const input = leadInputSchema.parse(req.body);
    const phone = requirePhone(input.phone);
    const listing = input.listingId ? await store.getListing(input.listingId) : null;
    if (input.listingId && !listing) throw notFound('Listing');

    let agentId: string;
    if (user.role === 'agent') {
      if (input.agentId && input.agentId !== user.id) throw forbidden('Agents can only create their own leads');
      agentId = user.id;
    } else if (input.agentId) {
      agentId = (await requireActiveUser(store, input.agentId)).id;
    } else {
      agentId = await routeLead(store);
    }

    const at = nowIso();
    const notes: LeadNote[] = [makeNote(user.id, 'system', `Lead captured from ${input.source}`, at)];
    if (input.note) notes.push(makeNote(user.id, 'note', input.note, at));
    const lead: Lead = {
      id: newId('ld'),
      name: input.name,
      phone,
      email: input.email ?? null,
      source: input.source,
      stage: 'new',
      budgetMin: input.budgetMin,
      budgetMax: input.budgetMax,
      district: input.district ?? listing?.district ?? null,
      listingId: listing?.id ?? null,
      agentId,
      value: listing ? listing.price : roundTo((input.budgetMin + input.budgetMax) / 2, 50_000),
      lostReason: null,
      notes,
      createdAt: at,
      lastContactAt: null,
      nextFollowUpAt: null,
    };
    res.status(201).json(await store.createLead(lead));
  });

  r.patch('/:id', async (req, res) => {
    const user = me(req);
    const patch = leadPatchSchema.parse(req.body);
    const lead = await loadVisibleLead(store, user, req.params['id'] as string);
    const at = nowIso();

    if (patch.agentId !== undefined && patch.agentId !== lead.agentId) {
      if (!canReassign(user.role)) throw forbidden('Only managers and admins can reassign leads', 'cannot_reassign');
      const [from, to] = await Promise.all([store.getUser(lead.agentId), requireActiveUser(store, patch.agentId)]);
      lead.agentId = to.id;
      lead.notes.push(makeNote(user.id, 'system', `Reassigned from ${from?.name ?? 'unassigned'} to ${to.name}`, at));
    }
    if (patch.listingId !== undefined && patch.listingId !== null && !(await store.getListing(patch.listingId))) {
      throw notFound('Listing');
    }
    if (patch.stage !== undefined) applyStage(lead, patch.stage, user.id, at);

    const { stage: _s, agentId: _a, ...rest } = patch;
    Object.assign(lead, rest);
    if (lead.budgetMin > lead.budgetMax) [lead.budgetMin, lead.budgetMax] = [lead.budgetMax, lead.budgetMin];
    res.json(await store.saveLead(lead));
  });

  r.post('/:id/notes', async (req, res) => {
    const user = me(req);
    const { body, kind } = noteSchema.parse(req.body);
    const lead = await loadVisibleLead(store, user, req.params['id'] as string);
    const note = makeNote(user.id, kind, body);
    lead.notes.push(note);
    if (kind === 'call' || kind === 'whatsapp') lead.lastContactAt = note.at;
    res.status(201).json(await store.saveLead(lead));
  });

  r.delete('/:id', requireRole('admin', 'manager'), async (req, res) => {
    const id = req.params['id'] as string;
    if (!(await store.deleteLead(id))) throw notFound('Lead');
    await store.deleteViewingsForLead(id);
    res.status(204).end();
  });

  return r;
}
