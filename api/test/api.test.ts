import request from 'supertest';
import type { Express } from 'express';
import { beforeEach, describe, expect, it } from 'vitest';
import type { DashboardStats, Lead, Listing, Session, User, Viewing } from '../src/shared/models';
import type { MemoryStore } from '../src/store';
import { bearer, login, setup } from './helpers';

let app: Express;
let store: MemoryStore;
let admin: string;
let agent: string;
let agentUser: User;

beforeEach(async () => {
  ({ app, store } = await setup());
  admin = await login(app, 'demo@demo.com');
  agent = await login(app, 'agent@demo.com');
  agentUser = (await store.findUserByEmail('agent@demo.com'))!;
});

describe('health & errors', () => {
  it('GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('unknown route returns error envelope', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('not_found');
  });

  it('requires a token', async () => {
    const res = await request(app).get('/api/leads');
    expect(res.status).toBe(401);
    expect(res.body.error).toMatchObject({ code: 'unauthorized' });
  });
});

describe('auth', () => {
  it('logs in with the demo admin', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'DEMO@demo.com', password: 'demo1234' });
    expect(res.status).toBe(200);
    const session = res.body as Session;
    expect(session.token).toEqual(expect.any(String));
    expect(session.user).toMatchObject({ email: 'demo@demo.com', role: 'admin' });
    expect(session.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a bad password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'demo@demo.com', password: 'wrong-pass' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('invalid_credentials');
  });

  it('GET /me returns the caller', async () => {
    const res = await request(app).get('/api/auth/me').set(bearer(agent));
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(agentUser.id);
  });

  it('registers a new admin and resets onboarding', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Mona Adel', email: 'mona@new.eg', password: 'longenough', brokerageName: 'Mona Homes' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('admin');
    const b = await request(app).get('/api/brokerage').set(bearer(res.body.token));
    expect(b.body).toMatchObject({ name: 'Mona Homes', onboarded: false });
  });

  it('rejects short passwords with a validation error', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'X', email: 'x@x.eg', password: 'short', brokerageName: 'B' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
  });
});

describe('lead visibility', () => {
  it('agent sees only own leads', async () => {
    const res = await request(app).get('/api/leads').set(bearer(agent));
    expect(res.status).toBe(200);
    const leads = res.body as Lead[];
    expect(leads.length).toBeGreaterThan(0);
    expect(leads.every((l) => l.agentId === agentUser.id)).toBe(true);
  });

  it("agent gets 403 on another agent's lead", async () => {
    const other = (await store.listLeads()).find((l) => l.agentId !== agentUser.id)!;
    const res = await request(app).get(`/api/leads/${other.id}`).set(bearer(agent));
    expect(res.status).toBe(403);
    const patch = await request(app).patch(`/api/leads/${other.id}`).set(bearer(agent)).send({ stage: 'contacted' });
    expect(patch.status).toBe(403);
  });

  it('admin sees all leads', async () => {
    const res = await request(app).get('/api/leads').set(bearer(admin));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength((await store.listLeads()).length);
    expect(new Set((res.body as Lead[]).map((l) => l.agentId)).size).toBeGreaterThan(1);
  });

  it('filters by stage', async () => {
    const res = await request(app).get('/api/leads?stage=won').set(bearer(admin));
    expect((res.body as Lead[]).every((l) => l.stage === 'won')).toBe(true);
  });
});

describe('lead create & update', () => {
  const input = { name: 'Hany Saad', phone: '010 1234-5678', source: 'facebook', budgetMin: 5e6, budgetMax: 6e6 };

  it('normalizes the phone and assigns the agent to themselves', async () => {
    const res = await request(app).post('/api/leads').set(bearer(agent)).send(input);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ phone: '201012345678', agentId: agentUser.id, stage: 'new' });
  });

  it('round-robins when an admin creates without agentId', async () => {
    const res = await request(app)
      .post('/api/leads')
      .set(bearer(admin))
      .send({ ...input, phone: '+20 115 555 4444' });
    expect(res.status).toBe(201);
    const assignee = await store.getUser(res.body.agentId);
    expect(assignee?.role).toBe('agent');
  });

  it('rejects an invalid phone with 422', async () => {
    const res = await request(app)
      .post('/api/leads')
      .set(bearer(agent))
      .send({ ...input, phone: '12345' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('invalid_phone');
  });

  it('stage change appends a stage note and touches lastContactAt', async () => {
    const lead = (await store.listLeads({ agentId: agentUser.id })).find((l) => l.stage === 'new')!;
    const res = await request(app).patch(`/api/leads/${lead.id}`).set(bearer(agent)).send({ stage: 'contacted' });
    expect(res.status).toBe(200);
    const updated = res.body as Lead;
    expect(updated.stage).toBe('contacted');
    expect(updated.notes.at(-1)).toMatchObject({ kind: 'stage', body: 'contacted', authorId: agentUser.id });
    expect(updated.notes).toHaveLength(lead.notes.length + 1);
    expect(updated.lastContactAt).not.toBe(lead.lastContactAt);
  });

  it('agent cannot reassign (403), manager can', async () => {
    const lead = (await store.listLeads({ agentId: agentUser.id }))[0]!;
    const denied = await request(app).patch(`/api/leads/${lead.id}`).set(bearer(agent)).send({ agentId: 'u4' });
    expect(denied.status).toBe(403);
    const manager = await login(app, 'karim@darelnil.eg');
    const ok = await request(app).patch(`/api/leads/${lead.id}`).set(bearer(manager)).send({ agentId: 'u4' });
    expect(ok.status).toBe(200);
    expect(ok.body.agentId).toBe('u4');
    expect((ok.body as Lead).notes.at(-1)).toMatchObject({ kind: 'system' });
  });

  it('adds call notes and updates lastContactAt', async () => {
    const lead = (await store.listLeads({ agentId: agentUser.id }))[0]!;
    const res = await request(app)
      .post(`/api/leads/${lead.id}/notes`)
      .set(bearer(agent))
      .send({ body: 'Called, will visit Friday', kind: 'call' });
    expect(res.status).toBe(201);
    const note = (res.body as Lead).notes.at(-1)!;
    expect(note).toMatchObject({ kind: 'call', body: 'Called, will visit Friday' });
    expect(res.body.lastContactAt).toBe(note.at);
  });

  it('only admin/manager can delete leads', async () => {
    const lead = (await store.listLeads({ agentId: agentUser.id }))[0]!;
    expect((await request(app).delete(`/api/leads/${lead.id}`).set(bearer(agent))).status).toBe(403);
    expect((await request(app).delete(`/api/leads/${lead.id}`).set(bearer(admin))).status).toBe(204);
    expect(await store.getLead(lead.id)).toBeNull();
  });
});

describe('public endpoints', () => {
  it('lists only available listings, no auth', async () => {
    const res = await request(app).get('/api/public/listings');
    expect(res.status).toBe(200);
    const listings = res.body as Listing[];
    expect(listings.length).toBeGreaterThan(0);
    expect(listings.every((l) => l.status === 'available')).toBe(true);
    const all = await store.listListings();
    expect(listings.length).toBeLessThan(all.length);
    const hidden = all.find((l) => l.status !== 'available')!;
    expect((await request(app).get(`/api/public/listings/${hidden.id}`)).status).toBe(404);
  });

  it('captures a website lead for the listing agent', async () => {
    const listing = (await store.listListings()).find((l) => l.status === 'available')!;
    const res = await request(app)
      .post('/api/public/leads')
      .send({ name: 'Web Visitor', phone: '01001234567', listingId: listing.id, message: 'Is it still available?' });
    expect(res.status).toBe(201);
    const agentUserForListing = await store.getUser(listing.agentId);
    expect(res.body).toEqual({ id: expect.any(String), agentName: agentUserForListing!.name });
    const lead = (await store.getLead(res.body.id))!;
    expect(lead).toMatchObject({ source: 'website', agentId: listing.agentId, phone: '201001234567' });
    expect(lead.budgetMin).toBeLessThanOrEqual(listing.price);
    expect(lead.budgetMax).toBeGreaterThanOrEqual(listing.price);
    expect(lead.notes.map((n) => [n.kind, n.body])).toEqual([
      ['system', 'Lead captured from website'],
      ['note', 'Is it still available?'],
    ]);
  });

  it('routes a lead without listing via round-robin', async () => {
    const res = await request(app).post('/api/public/leads').send({ name: 'Walk Up', phone: '+201234567890' });
    expect(res.status).toBe(201);
    const lead = (await store.getLead(res.body.id))!;
    expect((await store.getUser(lead.agentId))?.role).toBe('agent');
  });

  it('rejects bad phones with 422', async () => {
    const res = await request(app).post('/api/public/leads').send({ name: 'X', phone: '999' });
    expect(res.status).toBe(422);
  });
});

describe('listings', () => {
  const body = {
    title: 'Sunny apartment',
    type: 'apartment',
    purpose: 'sale',
    price: 9_500_000,
    area: 160,
    beds: 3,
    baths: 2,
    district: 'new-cairo',
    finishing: 'full',
    agentId: 'u3',
  };

  it('admin creates with server-assigned id/ref/art; agent forbidden', async () => {
    expect((await request(app).post('/api/listings').set(bearer(agent)).send(body)).status).toBe(403);
    const res = await request(app).post('/api/listings').set(bearer(admin)).send(body);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ...body, status: 'available', floor: null });
    expect(res.body.ref).toMatch(/^AQ-\d+$/);
    expect(res.body.art).toEqual(expect.any(Number));
  });

  it('filters by district', async () => {
    const res = await request(app).get('/api/listings?district=north-coast').set(bearer(agent));
    expect((res.body as Listing[]).every((l) => l.district === 'north-coast')).toBe(true);
  });
});

describe('viewings', () => {
  it('scheduling a viewing moves a new lead to viewing', async () => {
    const lead = (await store.listLeads({ agentId: agentUser.id })).find((l) => l.stage === 'new')!;
    const listing = (await store.listListings())[0]!;
    const at = new Date(Date.now() + 86_400_000).toISOString();
    const res = await request(app)
      .post('/api/viewings')
      .set(bearer(agent))
      .send({ leadId: lead.id, listingId: listing.id, at, durationMin: 45 });
    expect(res.status).toBe(201);
    expect(res.body as Viewing).toMatchObject({ leadId: lead.id, agentId: lead.agentId, status: 'scheduled' });
    const updated = (await store.getLead(lead.id))!;
    expect(updated.stage).toBe('viewing');
    expect(updated.notes.slice(-2).map((n) => n.kind)).toEqual(['stage', 'viewing']);

    const mine = await request(app).get('/api/viewings').set(bearer(agent));
    expect((mine.body as Viewing[]).every((v) => v.agentId === agentUser.id)).toBe(true);

    const patched = await request(app)
      .patch(`/api/viewings/${res.body.id}`)
      .set(bearer(agent))
      .send({ status: 'done', feedback: 'Loved it' });
    expect(patched.body).toMatchObject({ status: 'done', feedback: 'Loved it' });
  });
});

describe('stats', () => {
  it('returns the dashboard shape scoped to the caller', async () => {
    const res = await request(app).get('/api/stats/dashboard').set(bearer(admin));
    expect(res.status).toBe(200);
    const s = res.body as DashboardStats;
    expect(s).toMatchObject({
      openPipelineValue: expect.any(Number),
      newLeads30d: expect.any(Number),
      newLeadsPrev30d: expect.any(Number),
      viewingsThisWeek: expect.any(Number),
      wonValue90d: expect.any(Number),
      conversionPct: expect.any(Number),
    });
    expect(s.byStage).toHaveLength(6);
    expect(s.monthlyWon).toHaveLength(6);
    expect(Array.isArray(s.bySource)).toBe(true);
    expect(s.leaderboard.length).toBeGreaterThan(1);

    const mine = (await request(app).get('/api/stats/dashboard').set(bearer(agent))).body as DashboardStats;
    expect(mine.leaderboard.map((r) => r.agentId)).toEqual([agentUser.id]);
  });
});

describe('team', () => {
  const invite = {
    name: 'New Agent',
    email: 'new.agent@darelnil.eg',
    phone: '01112223344',
    role: 'agent',
    title: 'Agent',
  };

  it('only admins can invite', async () => {
    expect((await request(app).post('/api/users').set(bearer(agent)).send(invite)).status).toBe(403);
    const manager = await login(app, 'karim@darelnil.eg');
    expect((await request(app).post('/api/users').set(bearer(manager)).send(invite)).status).toBe(403);
    const res = await request(app).post('/api/users').set(bearer(admin)).send(invite);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: invite.email, phone: '201112223344', role: 'agent', active: true });
    expect((await request(app).post('/api/users').set(bearer(admin)).send(invite)).status).toBe(409);
  });

  it('any authed user can list the team; admin can deactivate', async () => {
    const list = await request(app).get('/api/users').set(bearer(agent));
    expect(list.status).toBe(200);
    expect((list.body as User[]).length).toBe(6);
    const res = await request(app).patch('/api/users/u4').set(bearer(admin)).send({ active: false });
    expect(res.body.active).toBe(false);
    const last = await request(app).patch('/api/users/u1').set(bearer(admin)).send({ role: 'agent' });
    expect(last.status).toBe(409);
  });
});
