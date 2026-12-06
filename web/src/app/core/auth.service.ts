import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AqarApi, type RegisterInput } from './api/api';
import type { Role, Session, User } from './models';
import { storage } from './storage';

const KEY = 'aqar.session';

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly api = inject(AqarApi);
  readonly session = signal<Session | null>(this.restore());
  readonly user = computed(() => this.session()?.user ?? null);
  readonly role = computed<Role | null>(() => this.user()?.role ?? null);
  readonly isManager = computed(() => this.role() === 'admin' || this.role() === 'manager');
  readonly isAdmin = computed(() => this.role() === 'admin');

  private restore(): Session | null {
    try {
      const s = JSON.parse(storage.get(KEY) ?? 'null') as Session | null;
      if (s?.token) this.api.setToken(s.token);
      return s;
    } catch {
      return null;
    }
  }

  private set(s: Session | null): void {
    this.session.set(s);
    this.api.setToken(s?.token ?? null);
    if (s) storage.set(KEY, JSON.stringify(s));
    else storage.remove(KEY);
  }

  async login(email: string, password: string): Promise<User> {
    const s = await this.api.login(email, password);
    this.set(s);
    return s.user;
  }

  async register(input: RegisterInput): Promise<User> {
    const s = await this.api.register(input);
    this.set(s);
    return s.user;
  }

  updateUser(user: User): void {
    const s = this.session();
    if (s) this.set({ ...s, user });
  }

  logout(): void {
    this.set(null);
  }
}

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(Auth);
  return auth.session()
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: { next: state.url } });
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  return auth.session() ? inject(Router).createUrlTree(['/app']) : true;
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  return auth.isAdmin() ? true : inject(Router).createUrlTree(['/app']);
};
