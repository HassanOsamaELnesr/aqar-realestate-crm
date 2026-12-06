import type { Brokerage, Lead, Listing, User, Viewing } from '../shared/models';
import { DEFAULT_BROKERAGE, type OwnerFilter, type SeedInput, type Store } from './store';

const clone = <T>(v: T): T => structuredClone(v);

/** In-process store backed by plain arrays. Used for dev/demo and tests. */
export class MemoryStore implements Store {
  readonly kind = 'memory' as const;
  private users: User[] = [];
  private hashes = new Map<string, string>();
  private brokerage: Brokerage | null = null;
  private listings: Listing[] = [];
  private leads: Lead[] = [];
  private viewings: Viewing[] = [];

  async isEmpty(): Promise<boolean> {
    return this.users.length === 0;
  }

  async seed(data: SeedInput): Promise<void> {
    this.brokerage = clone(data.brokerage);
    this.users = clone(data.users);
    this.hashes = new Map(Object.entries(data.passwordHashes));
    this.listings = clone(data.listings);
    this.leads = clone(data.leads);
    this.viewings = clone(data.viewings);
  }

  async close(): Promise<void> {}

  async listUsers(): Promise<User[]> {
    return clone(this.users);
  }
  async getUser(id: string): Promise<User | null> {
    return clone(this.users.find((u) => u.id === id) ?? null);
  }
  async findUserByEmail(email: string): Promise<User | null> {
    const e = email.trim().toLowerCase();
    return clone(this.users.find((u) => u.email.toLowerCase() === e) ?? null);
  }
  async createUser(user: User, passwordHash: string | null): Promise<User> {
    this.users.push(clone(user));
    if (passwordHash) this.hashes.set(user.id, passwordHash);
    return clone(user);
  }
  async updateUser(id: string, patch: Partial<Omit<User, 'id'>>): Promise<User | null> {
    const u = this.users.find((x) => x.id === id);
    if (!u) return null;
    Object.assign(u, clone(patch));
    return clone(u);
  }
  async getPasswordHash(userId: string): Promise<string | null> {
    return this.hashes.get(userId) ?? null;
  }
  async setPasswordHash(userId: string, hash: string): Promise<void> {
    this.hashes.set(userId, hash);
  }

  async getBrokerage(): Promise<Brokerage> {
    return clone(this.brokerage ?? DEFAULT_BROKERAGE);
  }
  async updateBrokerage(patch: Partial<Brokerage>): Promise<Brokerage> {
    this.brokerage = { ...(this.brokerage ?? DEFAULT_BROKERAGE), ...clone(patch) };
    return clone(this.brokerage);
  }

  async listListings(): Promise<Listing[]> {
    return clone(this.listings);
  }
  async getListing(id: string): Promise<Listing | null> {
    return clone(this.listings.find((l) => l.id === id) ?? null);
  }
  async createListing(listing: Listing): Promise<Listing> {
    this.listings.push(clone(listing));
    return clone(listing);
  }
  async updateListing(id: string, patch: Partial<Omit<Listing, 'id'>>): Promise<Listing | null> {
    const l = this.listings.find((x) => x.id === id);
    if (!l) return null;
    Object.assign(l, clone(patch));
    return clone(l);
  }
  async deleteListing(id: string): Promise<boolean> {
    const before = this.listings.length;
    this.listings = this.listings.filter((l) => l.id !== id);
    return this.listings.length < before;
  }

  async listLeads(filter: OwnerFilter = {}): Promise<Lead[]> {
    return clone(this.leads.filter((l) => !filter.agentId || l.agentId === filter.agentId));
  }
  async getLead(id: string): Promise<Lead | null> {
    return clone(this.leads.find((l) => l.id === id) ?? null);
  }
  async createLead(lead: Lead): Promise<Lead> {
    this.leads.push(clone(lead));
    return clone(lead);
  }
  async saveLead(lead: Lead): Promise<Lead> {
    const i = this.leads.findIndex((l) => l.id === lead.id);
    if (i === -1) this.leads.push(clone(lead));
    else this.leads[i] = clone(lead);
    return clone(lead);
  }
  async deleteLead(id: string): Promise<boolean> {
    const before = this.leads.length;
    this.leads = this.leads.filter((l) => l.id !== id);
    return this.leads.length < before;
  }

  async listViewings(filter: OwnerFilter = {}): Promise<Viewing[]> {
    return clone(this.viewings.filter((v) => !filter.agentId || v.agentId === filter.agentId));
  }
  async getViewing(id: string): Promise<Viewing | null> {
    return clone(this.viewings.find((v) => v.id === id) ?? null);
  }
  async createViewing(viewing: Viewing): Promise<Viewing> {
    this.viewings.push(clone(viewing));
    return clone(viewing);
  }
  async updateViewing(id: string, patch: Partial<Omit<Viewing, 'id'>>): Promise<Viewing | null> {
    const v = this.viewings.find((x) => x.id === id);
    if (!v) return null;
    Object.assign(v, clone(patch));
    return clone(v);
  }
  async deleteViewingsForLead(leadId: string): Promise<void> {
    this.viewings = this.viewings.filter((v) => v.leadId !== leadId);
  }
}
