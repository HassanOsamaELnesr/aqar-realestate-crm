import {
  canSeeLead,
  computeStats,
  fillTemplate,
  isOverdue,
  normalizeEgyptPhone,
  pickAgent,
} from './domain';
import { buildSeed } from './seed';

describe('domain rules', () => {
  const seed = buildSeed(Date.parse('2026-12-06T10:00:00Z'));

  it('normalizes Egyptian mobile numbers in every common format', () => {
    expect(normalizeEgyptPhone('010 1234 5678')).toBe('201012345678');
    expect(normalizeEgyptPhone('+20 11-2345-6789')).toBe('201123456789');
    expect(normalizeEgyptPhone('00201512345678')).toBe('201512345678');
    expect(normalizeEgyptPhone('0131234567')).toBeNull();
    expect(normalizeEgyptPhone('12345')).toBeNull();
  });

  it('lets agents see only their own leads', () => {
    expect(canSeeLead({ id: 'u3', role: 'agent' }, { agentId: 'u3' })).toBeTrue();
    expect(canSeeLead({ id: 'u3', role: 'agent' }, { agentId: 'u4' })).toBeFalse();
    expect(canSeeLead({ id: 'u2', role: 'manager' }, { agentId: 'u4' })).toBeTrue();
  });

  it('routes a new lead to the active agent with the fewest open leads', () => {
    const id = pickAgent(seed.users, seed.leads);
    const agents = seed.users.filter((u) => u.role === 'agent');
    const open = (a: string) =>
      seed.leads.filter((l) => l.agentId === a && !['won', 'lost'].includes(l.stage)).length;
    const min = Math.min(...agents.map((a) => open(a.id)));
    expect(open(id)).toBe(min);
  });

  it('fills WhatsApp templates', () => {
    expect(fillTemplate('Hi {name}, {agent} here', { name: 'Dina', agent: 'Yasmin' })).toBe(
      'Hi Dina, Yasmin here',
    );
  });

  it('flags open leads whose follow-up time has passed', () => {
    const now = Date.now();
    expect(
      isOverdue({ stage: 'contacted', nextFollowUpAt: new Date(now - 1000).toISOString() }, now),
    ).toBeTrue();
    expect(
      isOverdue({ stage: 'won', nextFollowUpAt: new Date(now - 1000).toISOString() }, now),
    ).toBeFalse();
  });

  it('computes dashboard stats that add up', () => {
    const s = computeStats(seed.leads, seed.viewings, Date.parse('2026-12-06T10:00:00Z'));
    expect(s.byStage.reduce((a, x) => a + x.count, 0)).toBe(seed.leads.length);
    expect(s.bySource.reduce((a, x) => a + x.count, 0)).toBe(seed.leads.length);
    expect(s.monthlyWon.length).toBe(6);
    expect(s.conversionPct).toBeGreaterThan(0);
    expect(s.openPipelineValue).toBe(
      s.byStage.filter((x) => !['won', 'lost'].includes(x.stage)).reduce((a, x) => a + x.value, 0),
    );
  });
});
