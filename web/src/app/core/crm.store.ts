import { Injectable, computed, inject, signal } from '@angular/core';
import { AqarApi, type LeadPatch, type UserInvite } from './api/api';
import { computeStats, fillTemplate, isOverdue, whatsappUrl } from './domain';
import { I18n } from './i18n/i18n.service';
import type {
  Brokerage,
  Lead,
  LeadInput,
  LeadNote,
  Listing,
  ListingInput,
  User,
  Viewing,
  ViewingInput,
} from './models';

type Status = 'idle' | 'loading' | 'ready' | 'error';

/** Client-side cache of the workspace, backed by whichever AqarApi is configured. */
@Injectable({ providedIn: 'root' })
export class CrmStore {
  private readonly api = inject(AqarApi);
  private readonly i18n = inject(I18n);

  readonly status = signal<Status>('idle');
  readonly brokerage = signal<Brokerage | null>(null);
  readonly users = signal<User[]>([]);
  readonly listings = signal<Listing[]>([]);
  readonly leads = signal<Lead[]>([]);
  readonly viewings = signal<Viewing[]>([]);

  readonly usersById = computed(() => new Map(this.users().map((u) => [u.id, u])));
  readonly listingsById = computed(() => new Map(this.listings().map((l) => [l.id, l])));
  readonly leadsById = computed(() => new Map(this.leads().map((l) => [l.id, l])));
  readonly stats = computed(() => computeStats(this.leads(), this.viewings()));
  readonly overdue = computed(() =>
    this.leads()
      .filter((l) => isOverdue(l))
      .sort((a, b) => Date.parse(a.nextFollowUpAt!) - Date.parse(b.nextFollowUpAt!)),
  );
  readonly agents = computed(() => this.users().filter((u) => u.active && u.role !== 'admin'));
  readonly isMock = this.api.kind === 'mock';

  private loading: Promise<void> | null = null;

  load(force = false): Promise<void> {
    if (this.status() === 'ready' && !force) return Promise.resolve();
    if (this.loading && !force) return this.loading;
    this.status.set('loading');
    this.loading = Promise.all([
      this.api.getBrokerage(),
      this.api.listUsers(),
      this.api.listListings(),
      this.api.listLeads(),
      this.api.listViewings(),
    ])
      .then(([b, u, li, le, v]) => {
        this.brokerage.set(b);
        this.users.set(u);
        this.listings.set(li);
        this.leads.set(le);
        this.viewings.set(v);
        this.status.set('ready');
      })
      .catch((e) => {
        this.status.set('error');
        throw e;
      })
      .finally(() => (this.loading = null));
    return this.loading;
  }

  clear(): void {
    this.status.set('idle');
    this.leads.set([]);
    this.viewings.set([]);
  }

  // ── helpers ─────────────────────────────────────────────
  userName(id: string | null | undefined): string {
    const u = id ? this.usersById().get(id) : undefined;
    if (!u) return this.i18n.t('common.none');
    return this.i18n.isAr() ? u.nameAr : u.name;
  }

  listingTitle(l: Listing | undefined | null): string {
    if (!l) return this.i18n.t('common.none');
    return this.i18n.isAr() ? l.titleAr : l.title;
  }

  compoundName(l: Listing): string {
    return this.i18n.isAr() ? l.compoundAr : l.compound;
  }

  whatsappFor(lead: Lead, agent: User | undefined): string {
    const b = this.brokerage();
    const listing = lead.listingId ? this.listingsById().get(lead.listingId) : undefined;
    const ar = this.i18n.isAr();
    const tpl = (ar ? b?.whatsappTemplateAr : b?.whatsappTemplate) ?? '';
    const text = fillTemplate(tpl, {
      name: lead.name.split(' ')[0],
      agent: agent ? (ar ? agent.nameAr : agent.name).split(' ')[0] : '',
      listing: listing
        ? `${this.listingTitle(listing)} (${listing.ref})`
        : ar
          ? 'طلبك'
          : 'your enquiry',
    });
    return whatsappUrl(lead.phone, text);
  }

  private replaceLead(lead: Lead): Lead {
    this.leads.update((list) => {
      const i = list.findIndex((l) => l.id === lead.id);
      return i === -1 ? [lead, ...list] : list.map((l) => (l.id === lead.id ? lead : l));
    });
    return lead;
  }

  // ── mutations ───────────────────────────────────────────
  async createLead(input: LeadInput): Promise<Lead> {
    return this.replaceLead(await this.api.createLead(input));
  }

  /** Optimistic stage moves keep the pipeline board snappy. */
  async updateLead(id: string, patch: LeadPatch): Promise<Lead> {
    const before = this.leadsById().get(id);
    if (before) this.replaceLead({ ...before, ...patch });
    try {
      return this.replaceLead(await this.api.updateLead(id, patch));
    } catch (e) {
      if (before) this.replaceLead(before);
      throw e;
    }
  }

  async addNote(
    id: string,
    body: string,
    kind: Extract<LeadNote['kind'], 'note' | 'call' | 'whatsapp'>,
  ): Promise<Lead> {
    return this.replaceLead(await this.api.addNote(id, body, kind));
  }

  async deleteLead(id: string): Promise<void> {
    await this.api.deleteLead(id);
    this.leads.update((l) => l.filter((x) => x.id !== id));
    this.viewings.update((v) => v.filter((x) => x.leadId !== id));
  }

  async createListing(input: ListingInput): Promise<Listing> {
    const l = await this.api.createListing(input);
    this.listings.update((list) => [l, ...list]);
    return l;
  }

  async updateListing(id: string, patch: Partial<ListingInput>): Promise<Listing> {
    const l = await this.api.updateListing(id, patch);
    this.listings.update((list) => list.map((x) => (x.id === id ? l : x)));
    return l;
  }

  async createViewing(input: ViewingInput): Promise<Viewing> {
    const v = await this.api.createViewing(input);
    this.viewings.update((list) => [...list, v]);
    // The server may have moved the lead's stage and added notes: refresh just that lead.
    const leads = await this.api.listLeads();
    this.leads.set(leads);
    return v;
  }

  async updateViewing(
    id: string,
    patch: Partial<Pick<Viewing, 'status' | 'feedback' | 'at'>>,
  ): Promise<Viewing> {
    const v = await this.api.updateViewing(id, patch);
    this.viewings.update((list) => list.map((x) => (x.id === id ? v : x)));
    return v;
  }

  async inviteUser(input: UserInvite): Promise<User> {
    const u = await this.api.inviteUser(input);
    this.users.update((list) => [...list, u]);
    return u;
  }

  async updateUser(
    id: string,
    patch: Partial<Pick<User, 'role' | 'active' | 'title' | 'name' | 'phone'>>,
  ): Promise<User> {
    const u = await this.api.updateUser(id, patch);
    this.users.update((list) => list.map((x) => (x.id === id ? u : x)));
    return u;
  }

  async updateBrokerage(patch: Partial<Brokerage>): Promise<Brokerage> {
    const b = await this.api.updateBrokerage(patch);
    this.brokerage.set(b);
    return b;
  }

  async resetDemo(): Promise<void> {
    await this.api.resetDemo?.();
    await this.load(true);
  }
}
