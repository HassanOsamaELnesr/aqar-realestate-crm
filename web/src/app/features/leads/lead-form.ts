import { ChangeDetectionStrategy, Component, computed, inject, model, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { ApiError } from '../../core/api/api';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { normalizeEgyptPhone } from '../../core/domain';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { DISTRICTS, SOURCES, type District, type LeadSource } from '../../core/models';
import { Toasts } from '../../core/toast.service';
import { Sheet } from '../../shared/ui';

export const egPhone = (c: AbstractControl): ValidationErrors | null =>
  !c.value || normalizeEgyptPhone(String(c.value)) ? null : { phone: true };

@Component({
  selector: 'app-lead-form',
  imports: [Sheet, ReactiveFormsModule, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [(open)]="open" [heading]="'leads.form.title' | t">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-grid">
          <label class="field span-2">
            <span>{{ 'leads.form.name' | t }}</span>
            <input
              class="input"
              formControlName="name"
              autocomplete="off"
              [attr.aria-invalid]="bad('name')"
            />
          </label>
          <label class="field">
            <span>{{ 'leads.form.phone' | t }}</span>
            <input
              class="input ltr"
              formControlName="phone"
              inputmode="tel"
              placeholder="010 1234 5678"
              aria-describedby="lf-phone-hint"
              [attr.aria-invalid]="bad('phone')"
            />
            @if (bad('phone')) {
              <span class="error-text" id="lf-phone-hint">{{ 'leads.form.phoneInvalid' | t }}</span>
            } @else {
              <span class="hint" id="lf-phone-hint">{{ 'leads.form.phoneHint' | t }}</span>
            }
          </label>
          <label class="field">
            <span>{{ 'leads.form.email' | t }}</span>
            <input class="input ltr" type="email" formControlName="email" autocomplete="off" />
          </label>
          <label class="field">
            <span>{{ 'leads.form.source' | t }}</span>
            <select class="input" style="width: 100%" formControlName="source">
              @for (s of sources; track s) {
                <option [value]="s">{{ 'sources.' + s | t }}</option>
              }
            </select>
          </label>
          <label class="field">
            <span>{{ 'leads.form.district' | t }}</span>
            <select class="input" style="width: 100%" formControlName="district">
              @for (d of districts; track d) {
                <option [value]="d">{{ 'districts.' + d | t }}</option>
              }
            </select>
          </label>
          <label class="field">
            <span>{{ 'leads.form.budgetMin' | t }}</span>
            <input
              class="input ltr num"
              type="number"
              min="0"
              step="250000"
              formControlName="budgetMin"
            />
          </label>
          <label class="field">
            <span>{{ 'leads.form.budgetMax' | t }}</span>
            <input
              class="input ltr num"
              type="number"
              min="0"
              step="250000"
              formControlName="budgetMax"
            />
          </label>
          <label class="field span-2">
            <span>{{ 'leads.form.listing' | t }}</span>
            <select class="input" style="width: 100%" formControlName="listingId">
              <option value="">{{ 'leads.form.anyListing' | t }}</option>
              @for (l of listings(); track l.id) {
                <option [value]="l.id">
                  {{ l.ref }} · {{ store.listingTitle(l) }} · {{ i18n.money(l.price, true) }}
                </option>
              }
            </select>
          </label>
          @if (auth.isManager()) {
            <label class="field span-2">
              <span>{{ 'leads.form.agent' | t }}</span>
              <select class="input" style="width: 100%" formControlName="agentId">
                <option value="">{{ 'leads.form.auto' | t }}</option>
                @for (a of store.agents(); track a.id) {
                  <option [value]="a.id">{{ store.userName(a.id) }}</option>
                }
              </select>
            </label>
          }
          <label class="field span-2">
            <span>{{ 'leads.form.note' | t }}</span>
            <textarea class="input" formControlName="note" rows="3"></textarea>
          </label>
        </div>
        @if (error()) {
          <p class="error-text" role="alert">{{ error() }}</p>
        }
        <div class="form-actions">
          <button type="button" class="btn btn-ghost" (click)="open.set(false)">
            {{ 'common.cancel' | t }}
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="busy()">
            {{ busy() ? ('common.saving' | t) : ('leads.form.save' | t) }}
          </button>
        </div>
      </form>
    </app-sheet>
  `,
})
export class LeadForm {
  readonly open = model(false);
  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(Auth);
  private readonly toasts = inject(Toasts);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly sources = SOURCES;
  protected readonly districts = DISTRICTS;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly listings = computed(() =>
    this.store.listings().filter((l) => l.status !== 'sold'),
  );

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, egPhone]],
    email: [''],
    source: ['facebook' as LeadSource],
    district: ['new-cairo' as District],
    budgetMin: [5_000_000],
    budgetMax: [8_000_000],
    listingId: [''],
    agentId: [''],
    note: [''],
  });

  protected bad(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    this.error.set('');
    const v = this.form.getRawValue();
    try {
      const lead = await this.store.createLead({
        ...v,
        email: v.email || null,
        listingId: v.listingId || null,
        agentId: v.agentId || null,
      });
      this.toasts.show(this.i18n.t('leads.created', { agent: this.store.userName(lead.agentId) }));
      this.open.set(false);
      this.form.reset();
      this.router.navigate(['/app/leads', lead.id]);
    } catch (e) {
      this.error.set(
        e instanceof ApiError && e.code === 'invalid_phone'
          ? this.i18n.t('leads.form.phoneInvalid')
          : this.i18n.t('common.errorBody'),
      );
    } finally {
      this.busy.set(false);
    }
  }
}
