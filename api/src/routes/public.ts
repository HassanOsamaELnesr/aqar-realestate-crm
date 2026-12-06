import { Router } from 'express';
import type { Lead, LeadNote } from '../shared/models';
import { notFound } from '../middleware/errors';
import { publicLeadSchema } from '../schemas';
import { budgetFromListing, makeNote, requirePhone, routeLead } from '../services/leads';
import { newId, nowIso } from '../util';
import type { Deps } from './deps';
import { filterListings } from './listings';

export function publicRoutes({ store, publicLimiter }: Deps): Router {
  const r = Router();
  r.use(publicLimiter);

  r.get('/listings', async (req, res) => {
    const available = (await store.listListings()).filter((l) => l.status === 'available');
    res.json(filterListings(available, req.query));
  });

  r.get('/listings/:id', async (req, res) => {
    const listing = await store.getListing(req.params['id'] as string);
    if (!listing || listing.status !== 'available') throw notFound('Listing');
    res.json(listing);
  });

  r.post('/leads', async (req, res) => {
    const input = publicLeadSchema.parse(req.body);
    const phone = requirePhone(input.phone);
    const listing = input.listingId ? await store.getListing(input.listingId) : null;
    if (input.listingId && (!listing || listing.status !== 'available')) throw notFound('Listing');

    let agentId = listing?.agentId ?? null;
    if (agentId) {
      const agent = await store.getUser(agentId);
      if (!agent?.active) agentId = null;
    }
    agentId ??= await routeLead(store);
    const agent = await store.getUser(agentId);

    const at = nowIso();
    const notes: LeadNote[] = [makeNote(agentId, 'system', 'Lead captured from website', at)];
    if (input.message) notes.push(makeNote(agentId, 'note', input.message, at));
    const budget = listing ? budgetFromListing(listing) : { budgetMin: 0, budgetMax: 0 };

    const lead: Lead = {
      id: newId('ld'),
      name: input.name,
      phone,
      email: input.email ?? null,
      source: 'website',
      stage: 'new',
      ...budget,
      district: listing?.district ?? input.district ?? null,
      listingId: listing?.id ?? null,
      agentId,
      value: listing?.price ?? 0,
      lostReason: null,
      notes,
      createdAt: at,
      lastContactAt: null,
      nextFollowUpAt: null,
    };
    await store.createLead(lead);
    res.status(201).json({ id: lead.id, agentName: agent?.name ?? '' });
  });

  return r;
}
