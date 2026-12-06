import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AqarApi, ApiError } from '../../core/api/api';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { DISTRICTS, type Listing } from '../../core/models';
import { Theme } from '../../core/theme.service';
import { Logo } from '../../shared/brand';
import { ElevationArt } from '../../shared/elevation-art';
import { Icon } from '../../shared/icon';
import { EmptyState, ErrorState, Sheet } from '../../shared/ui';
import { egPhone } from '../leads/lead-form';

@Component({
  selector: 'app-portal',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    TPipe,
    Logo,
    ElevationArt,
    Icon,
    Sheet,
    EmptyState,
    ErrorState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portal.html',
  styleUrl: './portal.css',
})
export class Portal {
  private readonly api = inject(AqarApi);
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(Theme);
  protected readonly districts = DISTRICTS;

  protected readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly listings = signal<Listing[]>([]);
  protected readonly brokerage = signal({ name: '', nameAr: '' });
  protected readonly district = signal('');
  protected readonly purpose = signal<'' | 'sale' | 'rent'>('');
  protected readonly selected = signal<Listing | null>(null);
  protected readonly open = signal(false);
  protected readonly busy = signal(false);
  protected readonly sentTo = signal('');
  protected readonly error = signal('');

  protected readonly filtered = computed(() =>
    this.listings()
      .filter((l) => !this.district() || l.district === this.district())
      .filter((l) => !this.purpose() || l.purpose === this.purpose())
      .sort((a, b) => Number(b.featured) - Number(a.featured)),
  );
  protected readonly bName = computed(() =>
    this.i18n.isAr() ? this.brokerage().nameAr : this.brokerage().name,
  );

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    phone: ['', [Validators.required, egPhone]],
    message: [''],
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.status.set('loading');
    Promise.all([this.api.publicListings(), this.api.publicBrokerage()])
      .then(([l, b]) => {
        this.listings.set(l);
        this.brokerage.set(b);
        this.status.set('ready');
      })
      .catch(() => this.status.set('error'));
  }

  protected title(l: Listing): string {
    return this.i18n.isAr() ? l.titleAr : l.title;
  }

  protected enquire(l: Listing): void {
    this.selected.set(l);
    this.sentTo.set('');
    this.error.set('');
    this.open.set(true);
  }

  async send(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const v = this.form.getRawValue();
      const res = await this.api.publicLead({ ...v, listingId: this.selected()?.id ?? null });
      this.sentTo.set(res.agentName.split(' ')[0]);
      this.form.reset();
    } catch (e) {
      this.error.set(
        e instanceof ApiError && e.status === 422
          ? this.i18n.t('leads.form.phoneInvalid')
          : this.i18n.t('common.errorBody'),
      );
    } finally {
      this.busy.set(false);
    }
  }
}
