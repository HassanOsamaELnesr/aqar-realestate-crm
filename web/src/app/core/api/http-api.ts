import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import type {
  Brokerage,
  Lead,
  LeadInput,
  Listing,
  ListingInput,
  Session,
  User,
  Viewing,
  ViewingInput,
} from '../models';
import {
  AqarApi,
  ApiError,
  type LeadPatch,
  type PublicLeadInput,
  type RegisterInput,
  type UserInvite,
} from './api';

/** Talks to the Express API in /api. Uses fetch to keep the bundle small. */
@Injectable()
export class HttpApi extends AqarApi {
  readonly kind = 'http' as const;
  private token: string | null = null;
  private readonly base = environment.apiUrl.replace(/\/$/, '');

  setToken(token: string | null): void {
    this.token = token;
  }

  private async req<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(this.base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).catch(() => {
      throw new ApiError(0, 'network', 'Network error');
    });
    if (res.status === 204) return undefined as T;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = (data as { error?: { code?: string; message?: string } }).error;
      throw new ApiError(res.status, err?.code ?? 'error', err?.message ?? res.statusText);
    }
    return data as T;
  }

  login(email: string, password: string) {
    return this.req<Session>('POST', '/auth/login', { email, password });
  }
  register(input: RegisterInput) {
    return this.req<Session>('POST', '/auth/register', input);
  }
  me() {
    return this.req<User>('GET', '/auth/me');
  }

  getBrokerage() {
    return this.req<Brokerage>('GET', '/brokerage');
  }
  updateBrokerage(patch: Partial<Brokerage>) {
    return this.req<Brokerage>('PUT', '/brokerage', patch);
  }

  listUsers() {
    return this.req<User[]>('GET', '/users');
  }
  inviteUser(input: UserInvite) {
    return this.req<User>('POST', '/users', input);
  }
  updateUser(id: string, patch: Partial<User>) {
    return this.req<User>('PATCH', `/users/${id}`, patch);
  }

  listListings() {
    return this.req<Listing[]>('GET', '/listings');
  }
  createListing(input: ListingInput) {
    return this.req<Listing>('POST', '/listings', input);
  }
  updateListing(id: string, patch: Partial<ListingInput>) {
    return this.req<Listing>('PATCH', `/listings/${id}`, patch);
  }
  deleteListing(id: string) {
    return this.req<void>('DELETE', `/listings/${id}`);
  }

  publicListings() {
    return this.req<Listing[]>('GET', '/public/listings');
  }
  async publicBrokerage() {
    // The public endpoint list does not expose the brokerage; the name is configured at build time.
    return { name: 'Dar El Nil Properties', nameAr: 'دار النيل للعقارات' };
  }
  publicLead(input: PublicLeadInput) {
    return this.req<{ id: string; agentName: string }>('POST', '/public/leads', input);
  }

  listLeads() {
    return this.req<Lead[]>('GET', '/leads');
  }
  createLead(input: LeadInput) {
    return this.req<Lead>('POST', '/leads', input);
  }
  updateLead(id: string, patch: LeadPatch) {
    return this.req<Lead>('PATCH', `/leads/${id}`, patch);
  }
  addNote(id: string, body: string, kind: 'note' | 'call' | 'whatsapp') {
    return this.req<Lead>('POST', `/leads/${id}/notes`, { body, kind });
  }
  deleteLead(id: string) {
    return this.req<void>('DELETE', `/leads/${id}`);
  }

  listViewings() {
    return this.req<Viewing[]>('GET', '/viewings');
  }
  createViewing(input: ViewingInput) {
    return this.req<Viewing>('POST', '/viewings', input);
  }
  updateViewing(id: string, patch: Partial<Viewing>) {
    return this.req<Viewing>('PATCH', `/viewings/${id}`, patch);
  }
}
