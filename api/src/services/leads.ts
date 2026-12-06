import { canSeeLead, normalizeEgyptPhone, pickAgent } from '../shared/domain';
import type { Lead, LeadNote, LeadStage, Listing, User, Viewing } from '../shared/models';
import type { Store } from '../store';
import { forbidden, notFound, unprocessable } from '../middleware/errors';
import { newId, nowIso } from '../util';

export function makeNote(authorId: string, kind: LeadNote['kind'], body: string, at = nowIso()): LeadNote {
  return { id: newId('n'), authorId, body, at, kind };
}

/** Normalizes an Egyptian mobile number or throws 422. */
export function requirePhone(raw: string): string {
  const phone = normalizeEgyptPhone(raw);
  if (!phone) throw unprocessable('Phone must be a valid Egyptian mobile number (e.g. 01001234567)', 'invalid_phone');
  return phone;
}

/** Round-robin among active users given the current leads. */
export async function routeLead(store: Store): Promise<string> {
  const [users, leads] = await Promise.all([store.listUsers(), store.listLeads()]);
  if (!users.some((u) => u.active)) throw unprocessable('No active users to assign the lead to', 'no_agents');
  return pickAgent(users, leads);
}

export async function requireActiveUser(store: Store, id: string): Promise<User> {
  const user = await store.getUser(id);
  if (!user || !user.active) throw unprocessable('agentId must reference an active team member', 'invalid_agent');
  return user;
}

export async function loadVisibleLead(store: Store, user: User, id: string): Promise<Lead> {
  const lead = await store.getLead(id);
  if (!lead) throw notFound('Lead');
  if (!canSeeLead(user, lead)) throw forbidden('This lead is assigned to another agent');
  return lead;
}

export function canSeeViewing(user: Pick<User, 'id' | 'role'>, v: Pick<Viewing, 'agentId'>): boolean {
  return canSeeLead(user, v);
}

/** Moves a lead to a new stage, recording a stage note and touching lastContactAt. */
export function applyStage(lead: Lead, stage: LeadStage, authorId: string, at = nowIso()): void {
  if (lead.stage === stage) return;
  lead.stage = stage;
  lead.notes.push(makeNote(authorId, 'stage', stage, at));
  lead.lastContactAt = at;
}

const roundTo = (n: number, step: number) => Math.round(n / step) * step;

/** Budget band around a listing's price (±10%), rounded sensibly for sale vs rent. */
export function budgetFromListing(listing: Pick<Listing, 'price' | 'purpose'>): {
  budgetMin: number;
  budgetMax: number;
} {
  const step = listing.purpose === 'rent' ? 1_000 : 50_000;
  return {
    budgetMin: Math.max(0, roundTo(listing.price * 0.9, step)),
    budgetMax: roundTo(listing.price * 1.1, step),
  };
}
