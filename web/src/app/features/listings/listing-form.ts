import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CrmStore } from '../../core/crm.store';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import {
  DISTRICTS,
  PROPERTY_TYPES,
  type District,
  type Listing,
  type ListingStatus,
  type PropertyType,
  type Purpose,
} from '../../core/models';
import { Toasts } from '../../core/toast.service';
import { Sheet } from '../../shared/ui';

@Component({
  selector: 'app-listing-form',
  imports: [Sheet, ReactiveFormsModule, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet
      [(open)]="open"
      [heading]="(listing() ? 'listings.form.editTitle' : 'listings.form.title') | t"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-grid">
          <label class="field span-2"
            ><span>{{ 'listings.form.titleEn' | t }}</span
            ><input class="input" formControlName="title"
          /></label>
          <label class="field span-2"
            ><span>{{ 'listings.form.titleAr' | t }}</span
            ><input class="input" dir="rtl" lang="ar" formControlName="titleAr"
          /></label>
          <label class="field">
            <span>{{ 'types.apartment' | t }} / {{ 'types.villa' | t }}</span>
            <select class="input" style="width: 100%" formControlName="type">
              @for (t of types; track t) {
                <option [value]="t">{{ 'types.' + t | t }}</option>
              }
            </select>
          </label>
          <div class="field">
            <span class="label" id="lf-purpose"
              >{{ 'purpose.sale' | t }} / {{ 'purpose.rent' | t }}</span
            >
            <div class="seg" role="group" aria-labelledby="lf-purpose">
              @for (p of purposes; track p) {
                <button
                  type="button"
                  [attr.aria-pressed]="form.controls.purpose.value === p"
                  (click)="form.controls.purpose.setValue(p)"
                >
                  {{ 'purpose.' + p | t }}
                </button>
              }
            </div>
          </div>
          <label class="field"
            ><span>{{ 'listings.form.compound' | t }}</span
            ><input class="input" formControlName="compound"
          /></label>
          <label class="field"
            ><span>{{ 'listings.form.compoundAr' | t }}</span
            ><input class="input" dir="rtl" lang="ar" formControlName="compoundAr"
          /></label>
          <label class="field">
            <span>{{ 'leads.form.district' | t }}</span>
            <select class="input" style="width: 100%" formControlName="district">
              @for (d of districts; track d) {
                <option [value]="d">{{ 'districts.' + d | t }}</option>
              }
            </select>
          </label>
          <label class="field">
            <span>{{
              (form.controls.purpose.value === 'rent'
                ? 'listings.form.priceRent'
                : 'listings.form.price'
              ) | t
            }}</span>
            <input
              class="input ltr num"
              type="number"
              min="0"
              formControlName="price"
              [attr.aria-invalid]="form.controls.price.invalid && form.controls.price.touched"
            />
          </label>
          <label class="field"
            ><span>{{ 'listings.form.area' | t }}</span
            ><input class="input ltr num" type="number" min="10" formControlName="area"
          /></label>
          <label class="field"
            ><span>{{ 'listings.form.beds' | t }}</span
            ><input class="input ltr num" type="number" min="0" max="12" formControlName="beds"
          /></label>
          <label class="field"
            ><span>{{ 'listings.form.baths' | t }}</span
            ><input class="input ltr num" type="number" min="0" max="12" formControlName="baths"
          /></label>
          <label class="field"
            ><span>{{ 'listings.form.delivery' | t }}</span
            ><input
              class="input ltr num"
              type="number"
              min="2024"
              max="2035"
              formControlName="deliveryYear"
              placeholder="—"
          /></label>
          <label class="field">
            <span>{{ 'listings.status' | t }}</span>
            <select class="input" style="width: 100%" formControlName="status">
              @for (s of statuses; track s) {
                <option [value]="s">{{ 'listingStatus.' + s | t }}</option>
              }
            </select>
          </label>
          <label class="field">
            <span>{{ 'finishing.full' | t }}</span>
            <select class="input" style="width: 100%" formControlName="finishing">
              @for (f of finishes; track f) {
                <option [value]="f">{{ 'finishing.' + f | t }}</option>
              }
            </select>
          </label>
          <label class="check span-2"
            ><input type="checkbox" formControlName="featured" />
            {{ 'listings.form.featured' | t }}</label
          >
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-ghost" (click)="open.set(false)">
            {{ 'common.cancel' | t }}
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="busy()">
            {{ busy() ? ('common.saving' | t) : ('listings.form.save' | t) }}
          </button>
        </div>
      </form>
    </app-sheet>
  `,
  styles: `
    .check {
      display: flex;
      gap: 10px;
      align-items: center;
      min-height: 44px;
      font-size: 15px;
    }
    .check input {
      width: 20px;
      height: 20px;
      accent-color: var(--accent);
    }
  `,
})
export class ListingForm {
  readonly open = model(false);
  readonly listing = input<Listing | null>(null);
  private readonly store = inject(CrmStore);
  private readonly i18n = inject(I18n);
  private readonly toasts = inject(Toasts);
  protected readonly busy = signal(false);
  protected readonly types = PROPERTY_TYPES;
  protected readonly districts = DISTRICTS;
  protected readonly purposes: Purpose[] = ['sale', 'rent'];
  protected readonly statuses: ListingStatus[] = ['available', 'reserved', 'sold'];
  protected readonly finishes: Listing['finishing'][] = ['core', 'semi', 'full', 'furnished'];

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', Validators.required],
    titleAr: ['', Validators.required],
    type: ['apartment' as PropertyType],
    purpose: ['sale' as Purpose],
    compound: ['', Validators.required],
    compoundAr: ['', Validators.required],
    district: ['new-cairo' as District],
    price: [0, [Validators.required, Validators.min(1)]],
    area: [150, [Validators.required, Validators.min(10)]],
    beds: [3],
    baths: [2],
    deliveryYear: [null as number | null],
    status: ['available' as ListingStatus],
    finishing: ['full' as Listing['finishing']],
    featured: [false],
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const l = this.listing();
      if (l) this.form.patchValue(l);
      else this.form.reset();
    });
  }

  async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    const v = this.form.getRawValue();
    try {
      const l = this.listing();
      if (l) await this.store.updateListing(l.id, v);
      else
        await this.store.createListing({
          ...v,
          floor: null,
          agentId: this.store.agents()[0]?.id ?? '',
        });
      this.toasts.show(this.i18n.t('listings.saved'));
      this.open.set(false);
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    } finally {
      this.busy.set(false);
    }
  }
}
