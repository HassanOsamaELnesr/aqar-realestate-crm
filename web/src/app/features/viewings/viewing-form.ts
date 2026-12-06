import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CrmStore } from '../../core/crm.store';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { OPEN_STAGES } from '../../core/models';
import { Toasts } from '../../core/toast.service';
import { Sheet } from '../../shared/ui';

function localDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

@Component({
  selector: 'app-viewing-form',
  imports: [Sheet, ReactiveFormsModule, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [(open)]="open" [heading]="'viewings.form.title' | t">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-grid">
          <label class="field span-2">
            <span>{{ 'viewings.form.lead' | t }}</span>
            <select class="input" style="width: 100%" formControlName="leadId" required>
              <option value="" disabled>—</option>
              @for (l of leads(); track l.id) {
                <option [value]="l.id">{{ l.name }} · {{ 'stages.' + l.stage | t }}</option>
              }
            </select>
          </label>
          <label class="field span-2">
            <span>{{ 'viewings.form.listing' | t }}</span>
            <select class="input" style="width: 100%" formControlName="listingId" required>
              <option value="" disabled>—</option>
              @for (l of listings(); track l.id) {
                <option [value]="l.id">{{ l.ref }} · {{ store.listingTitle(l) }}</option>
              }
            </select>
          </label>
          <label class="field">
            <span>{{ 'viewings.form.date' | t }}</span>
            <input class="input" type="date" formControlName="date" [min]="today" required />
          </label>
          <label class="field">
            <span>{{ 'viewings.form.time' | t }}</span>
            <input class="input" type="time" formControlName="time" step="900" required />
          </label>
          <div class="field span-2">
            <span class="label" id="vf-dur">{{ 'viewings.form.duration' | t }}</span>
            <div class="seg" role="group" aria-labelledby="vf-dur">
              @for (d of durations; track d) {
                <button
                  type="button"
                  [attr.aria-pressed]="form.controls.durationMin.value === d"
                  (click)="form.controls.durationMin.setValue(d)"
                >
                  {{ 'viewings.form.minutes' | t: { n: i18n.num(d) } }}
                </button>
              }
            </div>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-ghost" (click)="open.set(false)">
            {{ 'common.cancel' | t }}
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="busy() || form.invalid">
            {{ busy() ? ('common.saving' | t) : ('viewings.form.save' | t) }}
          </button>
        </div>
      </form>
    </app-sheet>
  `,
})
export class ViewingForm {
  readonly open = model(false);
  readonly leadId = input<string | null>(null);
  readonly listingId = input<string | null>(null);
  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  private readonly toasts = inject(Toasts);
  protected readonly busy = signal(false);
  protected readonly durations = [30, 45, 60];
  protected readonly today = localDate(new Date());

  protected readonly leads = computed(() =>
    this.store.leads().filter((l) => OPEN_STAGES.includes(l.stage)),
  );
  protected readonly listings = computed(() =>
    this.store.listings().filter((l) => l.status !== 'sold'),
  );

  protected readonly form = inject(FormBuilder).nonNullable.group({
    leadId: ['', Validators.required],
    listingId: ['', Validators.required],
    date: [localDate(new Date(Date.now() + 86_400_000)), Validators.required],
    time: ['11:00', Validators.required],
    durationMin: [45],
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const lead = this.leadId() ? this.store.leadsById().get(this.leadId()!) : null;
      this.form.patchValue({
        leadId: this.leadId() ?? '',
        listingId: this.listingId() ?? lead?.listingId ?? '',
      });
    });
  }

  async submit(): Promise<void> {
    if (this.form.invalid) return;
    this.busy.set(true);
    const v = this.form.getRawValue();
    try {
      await this.store.createViewing({
        leadId: v.leadId,
        listingId: v.listingId,
        at: new Date(`${v.date}T${v.time}:00`).toISOString(),
        durationMin: v.durationMin,
      });
      this.toasts.show(
        this.i18n.t('viewings.booked', { name: this.store.leadsById().get(v.leadId)?.name ?? '' }),
      );
      this.open.set(false);
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    } finally {
      this.busy.set(false);
    }
  }
}
