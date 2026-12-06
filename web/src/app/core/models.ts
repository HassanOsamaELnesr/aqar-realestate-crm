/**
 * Aqar domain model. Shared contract between the Angular client and the Express API
 * (api/src/types.ts mirrors this file — keep them in sync).
 */

export type Role = 'admin' | 'manager' | 'agent';

export interface User {
  id: string;
  name: string;
  nameAr: string;
  email: string;
  phone: string;
  role: Role;
  /** Two hex colours used to draw the initials avatar. */
  avatarHue: number;
  title: string;
  active: boolean;
  joinedAt: string; // ISO date
}

export type PropertyType =
  'apartment' | 'villa' | 'townhouse' | 'duplex' | 'penthouse' | 'chalet' | 'office';
export type Purpose = 'sale' | 'rent';
export type ListingStatus = 'available' | 'reserved' | 'sold';

export interface Listing {
  id: string;
  ref: string; // e.g. AQ-1042
  title: string;
  titleAr: string;
  type: PropertyType;
  purpose: Purpose;
  /** Price in EGP. For rent it is per month. */
  price: number;
  area: number; // m²
  beds: number;
  baths: number;
  floor: number | null;
  compound: string;
  compoundAr: string;
  district: District;
  finishing: 'core' | 'semi' | 'full' | 'furnished';
  deliveryYear: number | null;
  status: ListingStatus;
  agentId: string;
  /** Seed for the generated elevation drawing. */
  art: number;
  featured: boolean;
  createdAt: string;
}

export type District =
  | 'new-cairo'
  | 'sheikh-zayed'
  | 'october'
  | 'new-capital'
  | 'north-coast'
  | 'maadi'
  | 'zamalek'
  | 'mostakbal';

export type LeadStage = 'new' | 'contacted' | 'viewing' | 'negotiation' | 'won' | 'lost';
export type LeadSource =
  'facebook' | 'property-finder' | 'website' | 'walk-in' | 'referral' | 'dubizzle' | 'whatsapp';

export interface LeadNote {
  id: string;
  authorId: string;
  body: string;
  at: string;
  kind: 'note' | 'call' | 'whatsapp' | 'stage' | 'viewing' | 'system';
}

export interface Lead {
  id: string;
  name: string;
  phone: string; // E.164 without +, e.g. 201001234567
  email: string | null;
  source: LeadSource;
  stage: LeadStage;
  budgetMin: number;
  budgetMax: number;
  district: District | null;
  listingId: string | null;
  agentId: string;
  /** Expected commission-bearing deal value in EGP. */
  value: number;
  lostReason: string | null;
  notes: LeadNote[];
  createdAt: string;
  lastContactAt: string | null;
  nextFollowUpAt: string | null;
}

export type ViewingStatus = 'scheduled' | 'done' | 'no-show' | 'cancelled';

export interface Viewing {
  id: string;
  leadId: string;
  listingId: string;
  agentId: string;
  at: string;
  durationMin: number;
  status: ViewingStatus;
  feedback: string | null;
}

export interface Brokerage {
  name: string;
  nameAr: string;
  city: string;
  commissionPct: number;
  whatsappTemplate: string;
  whatsappTemplateAr: string;
  plan: 'starter' | 'growth' | 'brokerage';
  districts: District[];
  onboarded: boolean;
}

export interface Session {
  token: string;
  user: User;
}

export interface LeadInput {
  name: string;
  phone: string;
  email?: string | null;
  source: LeadSource;
  budgetMin: number;
  budgetMax: number;
  district?: District | null;
  listingId?: string | null;
  agentId?: string | null;
  note?: string;
}

export type ListingInput = Omit<Listing, 'id' | 'ref' | 'createdAt' | 'art'> & { art?: number };

export interface ViewingInput {
  leadId: string;
  listingId: string;
  at: string;
  durationMin: number;
}

export interface DashboardStats {
  openPipelineValue: number;
  newLeads30d: number;
  newLeadsPrev30d: number;
  viewingsThisWeek: number;
  wonValue90d: number;
  conversionPct: number;
  byStage: { stage: LeadStage; count: number; value: number }[];
  bySource: { source: LeadSource; count: number }[];
  monthlyWon: { month: string; value: number; count: number }[];
  leaderboard: { agentId: string; won: number; value: number; open: number }[];
}

export const STAGES: LeadStage[] = ['new', 'contacted', 'viewing', 'negotiation', 'won', 'lost'];
export const OPEN_STAGES: LeadStage[] = ['new', 'contacted', 'viewing', 'negotiation'];
export const SOURCES: LeadSource[] = [
  'facebook',
  'property-finder',
  'website',
  'walk-in',
  'referral',
  'dubizzle',
  'whatsapp',
];
export const DISTRICTS: District[] = [
  'new-cairo',
  'sheikh-zayed',
  'october',
  'new-capital',
  'north-coast',
  'maadi',
  'zamalek',
  'mostakbal',
];
export const PROPERTY_TYPES: PropertyType[] = [
  'apartment',
  'villa',
  'townhouse',
  'duplex',
  'penthouse',
  'chalet',
  'office',
];
