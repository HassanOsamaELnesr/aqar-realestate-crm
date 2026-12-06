import type {
  Brokerage,
  District,
  Lead,
  LeadInput,
  LeadNote,
  Listing,
  ListingInput,
  Session,
  User,
  Viewing,
  ViewingInput,
} from '../models';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  brokerageName: string;
}

export interface PublicLeadInput {
  name: string;
  phone: string;
  email?: string | null;
  listingId?: string | null;
  message?: string;
  district?: District | null;
}

export type LeadPatch = Partial<
  Pick<
    Lead,
    | 'stage'
    | 'agentId'
    | 'budgetMin'
    | 'budgetMax'
    | 'value'
    | 'nextFollowUpAt'
    | 'lostReason'
    | 'listingId'
    | 'name'
    | 'email'
  >
>;

export interface UserInvite {
  name: string;
  nameAr?: string;
  email: string;
  phone: string;
  role: User['role'];
  title: string;
}

/**
 * The data layer contract. `MockApi` implements it in the browser (GitHub Pages demo),
 * `HttpApi` against the Express API. Chosen by `environment.dataSource`.
 */
export abstract class AqarApi {
  abstract readonly kind: 'mock' | 'http';
  abstract setToken(token: string | null): void;

  abstract login(email: string, password: string): Promise<Session>;
  abstract register(input: RegisterInput): Promise<Session>;
  abstract me(): Promise<User>;

  abstract getBrokerage(): Promise<Brokerage>;
  abstract updateBrokerage(patch: Partial<Brokerage>): Promise<Brokerage>;

  abstract listUsers(): Promise<User[]>;
  abstract inviteUser(input: UserInvite): Promise<User>;
  abstract updateUser(
    id: string,
    patch: Partial<Pick<User, 'role' | 'active' | 'title' | 'name' | 'phone'>>,
  ): Promise<User>;

  abstract listListings(): Promise<Listing[]>;
  abstract createListing(input: ListingInput): Promise<Listing>;
  abstract updateListing(id: string, patch: Partial<ListingInput>): Promise<Listing>;
  abstract deleteListing(id: string): Promise<void>;

  abstract publicListings(): Promise<Listing[]>;
  abstract publicBrokerage(): Promise<Pick<Brokerage, 'name' | 'nameAr'>>;
  abstract publicLead(input: PublicLeadInput): Promise<{ id: string; agentName: string }>;

  abstract listLeads(): Promise<Lead[]>;
  abstract createLead(input: LeadInput): Promise<Lead>;
  abstract updateLead(id: string, patch: LeadPatch): Promise<Lead>;
  abstract addNote(
    id: string,
    body: string,
    kind: Extract<LeadNote['kind'], 'note' | 'call' | 'whatsapp'>,
  ): Promise<Lead>;
  abstract deleteLead(id: string): Promise<void>;

  abstract listViewings(): Promise<Viewing[]>;
  abstract createViewing(input: ViewingInput): Promise<Viewing>;
  abstract updateViewing(
    id: string,
    patch: Partial<Pick<Viewing, 'status' | 'feedback' | 'at'>>,
  ): Promise<Viewing>;

  /** Mock only: restore the seeded demo. */
  resetDemo?(): Promise<void>;
}
