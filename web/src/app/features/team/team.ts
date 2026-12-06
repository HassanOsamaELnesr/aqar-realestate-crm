import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError } from '../../core/api/api';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { OPEN_STAGES, type Role, type User } from '../../core/models';
import { Toasts } from '../../core/toast.service';
import { Avatar } from '../../shared/brand';
import { Icon } from '../../shared/icon';
import { Sheet } from '../../shared/ui';
import { egPhone } from '../leads/lead-form';

@Component({
  selector: 'app-team',
  imports: [ReactiveFormsModule, TPipe, Icon, Avatar, Sheet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="page-head">
        <div>
          <h1 class="page-title">{{ 'team.title' | t }}</h1>
          <p class="page-sub">
            {{ 'team.sub' | t: { count: i18n.num(store.users().length) } }} ·
            {{ 'settings.seats' | t: { used: i18n.num(activeCount()), total: i18n.num(10) } }}
          </p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" type="button" (click)="open.set(true)">
            <app-icon name="plus" [size]="18" />{{ 'team.invite' | t }}
          </button>
        </div>
      </header>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col">{{ 'team.col.name' | t }}</th>
              <th scope="col">{{ 'team.col.role' | t }}</th>
              <th scope="col" class="end">{{ 'team.col.open' | t }}</th>
              <th scope="col" class="end hide-sm">{{ 'team.col.won' | t }}</th>
              <th scope="col">{{ 'team.col.status' | t }}</th>
              <th scope="col">
                <span class="sr-only">{{ 'common.more' | t }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            @for (u of rows(); track u.user.id) {
              <tr [class.off]="!u.user.active">
                <td>
                  <span class="person">
                    <app-avatar [user]="u.user" [size]="36" />
                    <span class="p-text">
                      <span class="p-name"
                        >{{ i18n.isAr() ? u.user.nameAr : u.user.name }}
                        @if (u.user.id === auth.user()?.id) {
                          <span class="you">({{ 'common.you' | t }})</span>
                        }
                      </span>
                      <span class="p-mail ltr">{{ u.user.email }}</span>
                    </span>
                  </span>
                </td>
                <td>
                  <label class="sr-only" [for]="'role-' + u.user.id">{{
                    'team.col.role' | t
                  }}</label>
                  <select
                    class="input compact"
                    [id]="'role-' + u.user.id"
                    [value]="u.user.role"
                    (change)="setRole(u.user, $any($event.target).value)"
                    [disabled]="u.user.id === auth.user()?.id"
                  >
                    @for (r of roles; track r) {
                      <option [value]="r">{{ 'roles.' + r | t }}</option>
                    }
                  </select>
                </td>
                <td class="end num">{{ i18n.num(u.open) }}</td>
                <td class="end num hide-sm">{{ i18n.num(u.won) }}</td>
                <td>
                  <span class="badge" [class.badge-won]="u.user.active">{{
                    (u.user.active ? 'team.active' : 'team.inactive') | t
                  }}</span>
                </td>
                <td class="end">
                  @if (u.user.id !== auth.user()?.id) {
                    <button class="btn btn-ghost btn-sm" type="button" (click)="toggle(u.user)">
                      {{ (u.user.active ? 'team.deactivate' : 'team.activate') | t }}
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <app-sheet [(open)]="open" [heading]="'team.form.title' | t">
      <form [formGroup]="form" (ngSubmit)="invite()" novalidate>
        <div class="form-grid">
          <label class="field span-2"
            ><span>{{ 'team.form.name' | t }}</span
            ><input class="input" formControlName="name"
          /></label>
          <label class="field"
            ><span>{{ 'team.form.email' | t }}</span
            ><input class="input ltr" type="email" formControlName="email"
          /></label>
          <label class="field"
            ><span>{{ 'team.form.phone' | t }}</span
            ><input
              class="input ltr"
              inputmode="tel"
              formControlName="phone"
              placeholder="010 1234 5678"
          /></label>
          <label class="field">
            <span>{{ 'team.form.role' | t }}</span>
            <select class="input" style="width: 100%" formControlName="role">
              @for (r of roles; track r) {
                <option [value]="r">{{ 'roles.' + r | t }}</option>
              }
            </select>
          </label>
          <label class="field"
            ><span>{{ 'team.form.jobTitle' | t }}</span
            ><input class="input" formControlName="title"
          /></label>
        </div>
        @if (error()) {
          <p class="error-text" role="alert">{{ error() }}</p>
        }
        <div class="form-actions">
          <button type="button" class="btn btn-ghost" (click)="open.set(false)">
            {{ 'common.cancel' | t }}
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="form.invalid || busy()">
            {{ 'team.form.save' | t }}
          </button>
        </div>
      </form>
    </app-sheet>
  `,
  styles: `
    .table-wrap {
      overflow-x: auto;
      background: var(--raised);
      border-radius: var(--radius);
      padding: 12px 8px 4px;
    }
    .person {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .p-text {
      display: grid;
    }
    .p-name {
      font-weight: 600;
      white-space: nowrap;
    }
    .p-mail {
      font-size: 13px;
      color: var(--muted);
      text-align: start;
    }
    .you {
      color: var(--muted);
      font-weight: 400;
    }
    .input.compact {
      min-height: 36px;
      width: auto;
    }
    .end {
      text-align: end !important;
    }
    tr.off td {
      color: var(--muted);
    }
    @media (max-width: 640px) {
      .hide-sm {
        display: none;
      }
    }
  `,
})
export class Team {
  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(Auth);
  private readonly toasts = inject(Toasts);
  protected readonly roles: Role[] = ['admin', 'manager', 'agent'];
  protected readonly open = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly activeCount = computed(
    () => this.store.users().filter((u) => u.active).length,
  );
  protected readonly rows = computed(() => {
    const board = new Map(this.store.stats().leaderboard.map((r) => [r.agentId, r]));
    return this.store.users().map((user) => ({
      user,
      open: this.store.leads().filter((l) => l.agentId === user.id && OPEN_STAGES.includes(l.stage))
        .length,
      won: board.get(user.id)?.won ?? 0,
    }));
  });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, egPhone]],
    role: ['agent' as Role],
    title: ['Agent'],
  });

  async invite(): Promise<void> {
    if (this.form.invalid) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const u = await this.store.inviteUser(this.form.getRawValue());
      this.toasts.show(this.i18n.t('team.invited', { email: u.email }));
      this.open.set(false);
      this.form.reset();
    } catch (e) {
      this.error.set(
        e instanceof ApiError && e.code === 'email_taken'
          ? this.i18n.t('auth.emailTaken')
          : this.i18n.t('common.errorBody'),
      );
    } finally {
      this.busy.set(false);
    }
  }

  async setRole(u: User, role: Role): Promise<void> {
    try {
      await this.store.updateUser(u.id, { role });
      this.toasts.show(this.i18n.t('common.updated'));
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    }
  }

  async toggle(u: User): Promise<void> {
    try {
      await this.store.updateUser(u.id, { active: !u.active });
      this.toasts.show(this.i18n.t('common.updated'));
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    }
  }
}
