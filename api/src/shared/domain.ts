/**
 * Pure business rules shared by the in-browser mock API and the Express API
 * (api/src/shared/domain.ts is a copy). No Angular, no I/O.
 */
import {
  OPEN_STAGES,
  SOURCES,
  STAGES,
  type DashboardStats,
  type Lead,
  type LeadStage,
  type Role,
  type User,
  type Viewing,
} from './models';

const DAY = 86_400_000;

/** Agents only see their own leads; managers and admins see the whole brokerage. */
export function canSeeLead(user: Pick<User, 'id' | 'role'>, lead: Pick<Lead, 'agentId'>): boolean {
  return user.role !== 'agent' || lead.agentId === user.id;
}

export function canManageTeam(role: Role): boolean {
  return role === 'admin';
}

export function canEditListings(role: Role): boolean {
  return role === 'admin' || role === 'manager';
}

export function canReassign(role: Role): boolean {
  return role === 'admin' || role === 'manager';
}

/**
 * Round-robin lead routing: the active agent with the fewest open leads gets the next
 * lead; ties go to whoever was assigned least recently (stable by id).
 */
export function pickAgent(users: User[], leads: Lead[]): string {
  const agents = users.filter((u) => u.active && u.role === 'agent');
  const pool = agents.length ? agents : users.filter((u) => u.active);
  const open = (id: string) =>
    leads.filter((l) => l.agentId === id && OPEN_STAGES.includes(l.stage)).length;
  const lastAssigned = (id: string) =>
    Math.max(0, ...leads.filter((l) => l.agentId === id).map((l) => Date.parse(l.createdAt)));
  return [...pool].sort(
    (a, b) =>
      open(a.id) - open(b.id) ||
      lastAssigned(a.id) - lastAssigned(b.id) ||
      a.id.localeCompare(b.id),
  )[0].id;
}

/** Egyptian mobile numbers: accepts 010…, +2010…, 2010…, with spaces or dashes. Returns 20XXXXXXXXXX or null. */
export function normalizeEgyptPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d]/g, '');
  let n = digits;
  if (n.startsWith('0020')) n = n.slice(2);
  if (n.startsWith('01')) n = '2' + n;
  if (/^201[0125]\d{8}$/.test(n)) return n;
  return null;
}

export function fillTemplate(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
}

export function whatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function isOverdue(lead: Pick<Lead, 'nextFollowUpAt' | 'stage'>, now = Date.now()): boolean {
  return (
    !!lead.nextFollowUpAt &&
    OPEN_STAGES.includes(lead.stage) &&
    Date.parse(lead.nextFollowUpAt) < now
  );
}

export function computeStats(leads: Lead[], viewings: Viewing[], now = Date.now()): DashboardStats {
  const stageAt = (l: Lead, stage: LeadStage) => {
    const n = [...l.notes].reverse().find((x) => x.kind === 'stage' && x.body === stage);
    return n ? Date.parse(n.at) : Date.parse(l.createdAt);
  };
  const within = (t: number, from: number, to: number) => t >= from && t < to;
  const created = (l: Lead) => Date.parse(l.createdAt);

  const open = leads.filter((l) => OPEN_STAGES.includes(l.stage));
  const closed90 = leads.filter(
    (l) => (l.stage === 'won' || l.stage === 'lost') && stageAt(l, l.stage) >= now - 90 * DAY,
  );
  const won90 = closed90.filter((l) => l.stage === 'won');

  const weekStart = new Date(now);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 1) % 7)); // weeks start Saturday in Egypt
  const weekEnd = weekStart.getTime() + 7 * DAY;

  const months: DashboardStats['monthlyWon'] = [];
  for (let m = 5; m >= 0; m--) {
    const d = new Date(now);
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    d.setMonth(d.getMonth() - m);
    const from = d.getTime();
    const to = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    const won = leads.filter((l) => l.stage === 'won' && within(stageAt(l, 'won'), from, to));
    months.push({
      month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      value: won.reduce((s, l) => s + l.value, 0),
      count: won.length,
    });
  }

  const agentIds = [...new Set(leads.map((l) => l.agentId))];
  const leaderboard = agentIds
    .map((agentId) => {
      const mine = leads.filter((l) => l.agentId === agentId);
      const won = mine.filter((l) => l.stage === 'won' && stageAt(l, 'won') >= now - 90 * DAY);
      return {
        agentId,
        won: won.length,
        value: won.reduce((s, l) => s + l.value, 0),
        open: mine.filter((l) => OPEN_STAGES.includes(l.stage)).length,
      };
    })
    .sort((a, b) => b.value - a.value);

  return {
    openPipelineValue: open.reduce((s, l) => s + l.value, 0),
    newLeads30d: leads.filter((l) => created(l) >= now - 30 * DAY).length,
    newLeadsPrev30d: leads.filter((l) => within(created(l), now - 60 * DAY, now - 30 * DAY)).length,
    viewingsThisWeek: viewings.filter(
      (v) => v.status !== 'cancelled' && within(Date.parse(v.at), weekStart.getTime(), weekEnd),
    ).length,
    wonValue90d: won90.reduce((s, l) => s + l.value, 0),
    conversionPct: closed90.length ? Math.round((won90.length / closed90.length) * 100) : 0,
    byStage: STAGES.map((stage) => {
      const ls = leads.filter((l) => l.stage === stage);
      return { stage, count: ls.length, value: ls.reduce((s, l) => s + l.value, 0) };
    }),
    bySource: SOURCES.map((source) => ({
      source,
      count: leads.filter((l) => l.source === source).length,
    }))
      .filter((s) => s.count > 0)
      .sort((a, b) => b.count - a.count),
    monthlyWon: months,
    leaderboard,
  };
}
