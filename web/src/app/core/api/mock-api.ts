import { Injectable } from '@angular/core';
import {
  canEditListings,
  canManageTeam,
  canReassign,
  canSeeLead,
  normalizeEgyptPhone,
  pickAgent,
} from '../domain';
import type {
  Brokerage,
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
import { buildSeed, type SeedData } from '../seed';
import { storage } from '../storage';
import {
  AqarApi,
  ApiError,
  type LeadPatch,
  type PublicLeadInput,
  type RegisterInput,
  type UserInvite,
} from './api';

const KEY = 'aqar.demo.v1';
const uid = (p: string) => `${p}_${Math.random().toString(16).slice(2, 10)}`;
const clone = <T>(v: T): T => structuredClone(v);

/**
 * In-browser implementation of the Aqar API for the GitHub Pages demo.
 * Same rules as the Express API (shared domain.ts), persisted to localStorage.
 */
@Injectable()
export class MockApi extends AqarApi {
  readonly kind = 'mock' as const;
  private db: SeedData = this.load();
  private token: string | null = null;
  /** Simulated network latency so loading states are real. */
  latency = 260;

  private load(): SeedData {
    const raw = storage.get(KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as SeedData;
      } catch {
        /* fall through to a fresh seed */
      }
    }
    return buildSeed();
  }

  private persist(): void {
    storage.set(KEY, JSON.stringify(this.db));
  }

  private wait<T>(fn: () => T): Promise<T> {
    return new Promise((resolve, reject) =>
      setTimeout(() => {
        try {
          const out = fn();
          this.persist();
          resolve(clone(out));
        } catch (e) {
          reject(e);
        }
      }, this.latency),
    );
  }

  setToken(token: string | null): void {
    this.token = token;
  }

  private me_(): User {
    const id = this.token?.startsWith('mock.') ? this.token.slice(5) : null;
    const user = this.db.users.find((u) => u.id === id && u.active);
    if (!user) throw new ApiError(401, 'unauthorized', 'Sign in again');
    return user;
  }

  private lead_(id: string): Lead {
    const me = this.me_();
    const lead = this.db.leads.find((l) => l.id === id);
    if (!lead) throw new ApiError(404, 'not_found', 'Lead not found');
    if (!canSeeLead(me, lead)) throw new ApiError(403, 'forbidden', 'Not your lead');
    return lead;
  }

  private note(lead: Lead, kind: LeadNote['kind'], body: string, authorId: string): void {
    const at = new Date().toISOString();
    lead.notes.push({ id: uid('n'), authorId, body, at, kind });
    if (kind !== 'system') lead.lastContactAt = at;
  }

  override async resetDemo(): Promise<void> {
    this.db = buildSeed();
    this.persist();
  }

  login(email: string, password: string): Promise<Session> {
    return this.wait(() => {
      const user = this.db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!user || this.db.passwords[user.email] !== password || !user.active) {
        throw new ApiError(401, 'invalid_credentials', 'Invalid email or password');
      }
      return { token: `mock.${user.id}`, user };
    });
  }

  register(input: RegisterInput): Promise<Session> {
    return this.wait(() => {
      const email = input.email.trim().toLowerCase();
      if (this.db.users.some((u) => u.email === email))
        throw new ApiError(409, 'email_taken', 'Email already registered');
      const user: User = {
        id: uid('u'),
        name: input.name,
        nameAr: input.name,
        email,
        phone: '',
        role: 'admin',
        avatarHue: Math.floor(Math.random() * 360),
        title: 'Owner',
        active: true,
        joinedAt: new Date().toISOString(),
      };
      this.db.users.push(user);
      this.db.passwords[email] = input.password;
      this.db.brokerage = {
        ...this.db.brokerage,
        name: input.brokerageName,
        nameAr: input.brokerageName,
        onboarded: false,
      };
      return { token: `mock.${user.id}`, user };
    });
  }

  me(): Promise<User> {
    return this.wait(() => this.me_());
  }

  getBrokerage(): Promise<Brokerage> {
    return this.wait(() => (this.me_(), this.db.brokerage));
  }

  updateBrokerage(patch: Partial<Brokerage>): Promise<Brokerage> {
    return this.wait(() => {
      if (!canManageTeam(this.me_().role)) throw new ApiError(403, 'forbidden', 'Owner only');
      this.db.brokerage = { ...this.db.brokerage, ...patch };
      return this.db.brokerage;
    });
  }

  listUsers(): Promise<User[]> {
    return this.wait(() => (this.me_(), this.db.users));
  }

  inviteUser(input: UserInvite): Promise<User> {
    return this.wait(() => {
      if (!canManageTeam(this.me_().role)) throw new ApiError(403, 'forbidden', 'Owner only');
      const email = input.email.trim().toLowerCase();
      if (this.db.users.some((u) => u.email === email))
        throw new ApiError(409, 'email_taken', 'Email already in team');
      const user: User = {
        id: uid('u'),
        name: input.name,
        nameAr: input.nameAr || input.name,
        email,
        phone: normalizeEgyptPhone(input.phone) ?? input.phone,
        role: input.role,
        title: input.title,
        avatarHue: Math.floor(Math.random() * 360),
        active: true,
        joinedAt: new Date().toISOString(),
      };
      this.db.users.push(user);
      return user;
    });
  }

  updateUser(id: string, patch: Partial<User>): Promise<User> {
    return this.wait(() => {
      const me = this.me_();
      const user = this.db.users.find((u) => u.id === id);
      if (!user) throw new ApiError(404, 'not_found', 'User not found');
      if (me.id !== id && !canManageTeam(me.role))
        throw new ApiError(403, 'forbidden', 'Owner only');
      if ((patch.role && patch.role !== 'admin') || patch.active === false) {
        const admins = this.db.users.filter((u) => u.role === 'admin' && u.active && u.id !== id);
        if (user.role === 'admin' && !admins.length)
          throw new ApiError(409, 'last_admin', 'Keep at least one owner');
      }
      Object.assign(user, patch);
      return user;
    });
  }

  listListings(): Promise<Listing[]> {
    return this.wait(() => (this.me_(), this.db.listings));
  }

  createListing(input: ListingInput): Promise<Listing> {
    return this.wait(() => {
      if (!canEditListings(this.me_().role)) throw new ApiError(403, 'forbidden', 'Managers only');
      const maxRef = Math.max(
        1000,
        ...this.db.listings.map((l) => Number(l.ref.split('-')[1]) || 0),
      );
      const listing: Listing = {
        ...input,
        id: uid('l'),
        ref: `AQ-${maxRef + 1}`,
        art: input.art ?? Math.floor(Math.random() * 10_000),
        createdAt: new Date().toISOString(),
      };
      this.db.listings.unshift(listing);
      return listing;
    });
  }

  updateListing(id: string, patch: Partial<ListingInput>): Promise<Listing> {
    return this.wait(() => {
      if (!canEditListings(this.me_().role)) throw new ApiError(403, 'forbidden', 'Managers only');
      const listing = this.db.listings.find((l) => l.id === id);
      if (!listing) throw new ApiError(404, 'not_found', 'Listing not found');
      Object.assign(listing, patch);
      return listing;
    });
  }

  deleteListing(id: string): Promise<void> {
    return this.wait(() => {
      if (this.me_().role !== 'admin') throw new ApiError(403, 'forbidden', 'Owner only');
      this.db.listings = this.db.listings.filter((l) => l.id !== id);
    });
  }

  publicListings(): Promise<Listing[]> {
    return this.wait(() => this.db.listings.filter((l) => l.status === 'available'));
  }

  publicBrokerage() {
    return this.wait(() => ({ name: this.db.brokerage.name, nameAr: this.db.brokerage.nameAr }));
  }

  publicLead(input: PublicLeadInput): Promise<{ id: string; agentName: string }> {
    return this.wait(() => {
      const phone = normalizeEgyptPhone(input.phone);
      if (!phone) throw new ApiError(422, 'invalid_phone', 'Invalid Egyptian mobile number');
      const listing = input.listingId
        ? this.db.listings.find((l) => l.id === input.listingId && l.status === 'available')
        : null;
      const agentId = listing?.agentId ?? pickAgent(this.db.users, this.db.leads);
      const now = new Date().toISOString();
      const lead: Lead = {
        id: uid('ld'),
        name: input.name.trim(),
        phone,
        email: input.email || null,
        source: 'website',
        stage: 'new',
        budgetMin: listing ? Math.round(listing.price * 0.9) : 0,
        budgetMax: listing ? Math.round(listing.price * 1.1) : 0,
        district: listing?.district ?? input.district ?? null,
        listingId: listing?.id ?? null,
        agentId,
        value: listing?.price ?? 0,
        lostReason: null,
        notes: [],
        createdAt: now,
        lastContactAt: null,
        nextFollowUpAt: new Date(Date.now() + 2 * 3_600_000).toISOString(),
      };
      this.note(lead, 'system', 'Lead captured from website', agentId);
      if (input.message?.trim()) this.note(lead, 'note', input.message.trim(), agentId);
      lead.lastContactAt = null;
      this.db.leads.unshift(lead);
      return { id: lead.id, agentName: this.db.users.find((u) => u.id === agentId)?.name ?? '' };
    });
  }

  listLeads(): Promise<Lead[]> {
    return this.wait(() => {
      const me = this.me_();
      return this.db.leads.filter((l) => canSeeLead(me, l));
    });
  }

  createLead(input: LeadInput): Promise<Lead> {
    return this.wait(() => {
      const me = this.me_();
      const phone = normalizeEgyptPhone(input.phone);
      if (!phone) throw new ApiError(422, 'invalid_phone', 'Invalid Egyptian mobile number');
      const agentId =
        me.role === 'agent' ? me.id : input.agentId || pickAgent(this.db.users, this.db.leads);
      const listing = input.listingId
        ? this.db.listings.find((l) => l.id === input.listingId)
        : null;
      const now = new Date().toISOString();
      const lead: Lead = {
        id: uid('ld'),
        name: input.name.trim(),
        phone,
        email: input.email || null,
        source: input.source,
        stage: 'new',
        budgetMin: input.budgetMin,
        budgetMax: input.budgetMax,
        district: listing?.district ?? input.district ?? null,
        listingId: listing?.id ?? null,
        agentId,
        value: listing?.price ?? Math.round((input.budgetMin + input.budgetMax) / 2),
        lostReason: null,
        notes: [],
        createdAt: now,
        lastContactAt: null,
        nextFollowUpAt: new Date(Date.now() + 86_400_000).toISOString(),
      };
      this.note(lead, 'system', `Lead captured from ${input.source}`, me.id);
      if (input.note?.trim()) this.note(lead, 'note', input.note.trim(), me.id);
      this.db.leads.unshift(lead);
      return lead;
    });
  }

  updateLead(id: string, patch: LeadPatch): Promise<Lead> {
    return this.wait(() => {
      const me = this.me_();
      const lead = this.lead_(id);
      if (patch.agentId && patch.agentId !== lead.agentId) {
        if (!canReassign(me.role)) throw new ApiError(403, 'forbidden', 'Managers only');
        const agent = this.db.users.find((u) => u.id === patch.agentId);
        if (!agent) throw new ApiError(404, 'not_found', 'Agent not found');
        this.note(lead, 'system', `Reassigned to ${agent.name}`, me.id);
      }
      if (patch.stage && patch.stage !== lead.stage) {
        this.note(lead, 'stage', patch.stage, me.id);
        if (patch.stage === 'won' || patch.stage === 'lost')
          patch = { ...patch, nextFollowUpAt: null };
        if (patch.stage !== 'lost') patch = { ...patch, lostReason: null };
      }
      Object.assign(lead, patch);
      return lead;
    });
  }

  addNote(id: string, body: string, kind: 'note' | 'call' | 'whatsapp'): Promise<Lead> {
    return this.wait(() => {
      const me = this.me_();
      const lead = this.lead_(id);
      this.note(lead, kind, body, me.id);
      return lead;
    });
  }

  deleteLead(id: string): Promise<void> {
    return this.wait(() => {
      if (!canReassign(this.me_().role)) throw new ApiError(403, 'forbidden', 'Managers only');
      this.lead_(id);
      this.db.leads = this.db.leads.filter((l) => l.id !== id);
      this.db.viewings = this.db.viewings.filter((v) => v.leadId !== id);
    });
  }

  listViewings(): Promise<Viewing[]> {
    return this.wait(() => {
      const me = this.me_();
      return this.db.viewings.filter((v) => me.role !== 'agent' || v.agentId === me.id);
    });
  }

  createViewing(input: ViewingInput): Promise<Viewing> {
    return this.wait(() => {
      const me = this.me_();
      const lead = this.lead_(input.leadId);
      const listing = this.db.listings.find((l) => l.id === input.listingId);
      if (!listing) throw new ApiError(404, 'not_found', 'Listing not found');
      const viewing: Viewing = {
        id: uid('v'),
        leadId: lead.id,
        listingId: listing.id,
        agentId: lead.agentId,
        at: input.at,
        durationMin: input.durationMin,
        status: 'scheduled',
        feedback: null,
      };
      this.db.viewings.push(viewing);
      if (lead.stage === 'new' || lead.stage === 'contacted') {
        this.note(lead, 'stage', 'viewing', me.id);
        lead.stage = 'viewing';
      }
      this.note(lead, 'viewing', `${listing.ref} · ${input.at}`, me.id);
      if (!lead.listingId) lead.listingId = listing.id;
      return viewing;
    });
  }

  updateViewing(id: string, patch: Partial<Viewing>): Promise<Viewing> {
    return this.wait(() => {
      const me = this.me_();
      const viewing = this.db.viewings.find((v) => v.id === id);
      if (!viewing || (me.role === 'agent' && viewing.agentId !== me.id))
        throw new ApiError(404, 'not_found', 'Viewing not found');
      Object.assign(viewing, patch);
      return viewing;
    });
  }
}
