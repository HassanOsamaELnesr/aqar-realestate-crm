import { MockApi } from './mock-api';

describe('MockApi (in-browser demo backend)', () => {
  let api: MockApi;

  beforeEach(async () => {
    localStorage.clear();
    api = new MockApi();
    api.latency = 0;
    await api.resetDemo();
  });

  it('signs in the demo owner and rejects a wrong password', async () => {
    const s = await api.login('demo@demo.com', 'demo1234');
    expect(s.user.role).toBe('admin');
    await expectAsync(api.login('demo@demo.com', 'nope')).toBeRejected();
  });

  it('shows an agent only their own leads', async () => {
    const s = await api.login('agent@demo.com', 'demo1234');
    api.setToken(s.token);
    const leads = await api.listLeads();
    expect(leads.length).toBeGreaterThan(0);
    expect(leads.every((l) => l.agentId === s.user.id)).toBeTrue();
  });

  it('logs a stage note when a lead moves through the pipeline', async () => {
    api.setToken((await api.login('demo@demo.com', 'demo1234')).token);
    const lead = (await api.listLeads()).find((l) => l.stage === 'new')!;
    const updated = await api.updateLead(lead.id, { stage: 'contacted' });
    expect(updated.stage).toBe('contacted');
    expect(updated.notes.at(-1)).toEqual(
      jasmine.objectContaining({ kind: 'stage', body: 'contacted' }),
    );
  });

  it('forbids agents from reassigning leads', async () => {
    const s = await api.login('agent@demo.com', 'demo1234');
    api.setToken(s.token);
    const lead = (await api.listLeads())[0];
    await expectAsync(api.updateLead(lead.id, { agentId: 'u4' })).toBeRejected();
  });

  it('captures a public enquiry and assigns it to the listing agent', async () => {
    const listing = (await api.publicListings())[0];
    const res = await api.publicLead({
      name: 'Mona Saad',
      phone: '0122 345 6789',
      listingId: listing.id,
      message: 'Is it still available?',
    });
    expect(res.agentName).toBeTruthy();
    api.setToken((await api.login('demo@demo.com', 'demo1234')).token);
    const lead = (await api.listLeads()).find((l) => l.id === res.id)!;
    expect(lead.phone).toBe('201223456789');
    expect(lead.agentId).toBe(listing.agentId);
    expect(lead.source).toBe('website');
  });

  it('rejects an invalid phone on public capture', async () => {
    await expectAsync(api.publicLead({ name: 'X', phone: '123' })).toBeRejected();
  });

  it('moves a lead to Viewing when a viewing is booked', async () => {
    api.setToken((await api.login('demo@demo.com', 'demo1234')).token);
    const lead = (await api.listLeads()).find((l) => l.stage === 'contacted')!;
    const listing = (await api.listListings())[0];
    await api.createViewing({
      leadId: lead.id,
      listingId: listing.id,
      at: new Date().toISOString(),
      durationMin: 45,
    });
    const after = (await api.listLeads()).find((l) => l.id === lead.id)!;
    expect(after.stage).toBe('viewing');
  });
});
