import type { Brokerage, Lead, Listing, User, Viewing } from '../shared/models';

export interface SeedInput {
  brokerage: Brokerage;
  users: User[];
  /** bcrypt hashes keyed by user id. */
  passwordHashes: Record<string, string>;
  listings: Listing[];
  leads: Lead[];
  viewings: Viewing[];
}

export interface OwnerFilter {
  agentId?: string;
}

/**
 * Persistence boundary. Every method returns plain copies of the domain objects —
 * callers may mutate results freely and must call an update method to persist.
 */
export interface Store {
  readonly kind: 'memory' | 'mongo';
  isEmpty(): Promise<boolean>;
  seed(data: SeedInput): Promise<void>;
  close(): Promise<void>;

  listUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | null>;
  findUserByEmail(email: string): Promise<User | null>;
  createUser(user: User, passwordHash: string | null): Promise<User>;
  updateUser(id: string, patch: Partial<Omit<User, 'id'>>): Promise<User | null>;
  getPasswordHash(userId: string): Promise<string | null>;
  setPasswordHash(userId: string, hash: string): Promise<void>;

  getBrokerage(): Promise<Brokerage>;
  updateBrokerage(patch: Partial<Brokerage>): Promise<Brokerage>;

  listListings(): Promise<Listing[]>;
  getListing(id: string): Promise<Listing | null>;
  createListing(listing: Listing): Promise<Listing>;
  updateListing(id: string, patch: Partial<Omit<Listing, 'id'>>): Promise<Listing | null>;
  deleteListing(id: string): Promise<boolean>;

  listLeads(filter?: OwnerFilter): Promise<Lead[]>;
  getLead(id: string): Promise<Lead | null>;
  createLead(lead: Lead): Promise<Lead>;
  /** Replaces the stored lead (including its notes). */
  saveLead(lead: Lead): Promise<Lead>;
  deleteLead(id: string): Promise<boolean>;

  listViewings(filter?: OwnerFilter): Promise<Viewing[]>;
  getViewing(id: string): Promise<Viewing | null>;
  createViewing(viewing: Viewing): Promise<Viewing>;
  updateViewing(id: string, patch: Partial<Omit<Viewing, 'id'>>): Promise<Viewing | null>;
  deleteViewingsForLead(leadId: string): Promise<void>;
}

export const DEFAULT_BROKERAGE: Brokerage = {
  name: 'My Brokerage',
  nameAr: '',
  city: 'Cairo',
  commissionPct: 2.5,
  whatsappTemplate: 'Hi {name}, this is {agent}. Following up on {listing} — would you like to book a viewing?',
  whatsappTemplateAr: 'أهلاً {name}، معك {agent}. بخصوص {listing} — تحب نحدد معاد معاينة؟',
  plan: 'starter',
  districts: [],
  onboarded: false,
};
