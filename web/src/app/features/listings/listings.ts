import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { DISTRICTS, PROPERTY_TYPES, type Listing } from '../../core/models';
import { Theme } from '../../core/theme.service';
import { Avatar } from '../../shared/brand';
import { ElevationArt } from '../../shared/elevation-art';
import { Icon } from '../../shared/icon';
import { EmptyState } from '../../shared/ui';
import { ListingForm } from './listing-form';

@Component({
  selector: 'app-listings',
  imports: [FormsModule, TPipe, Icon, Avatar, ElevationArt, EmptyState, ListingForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './listings.html',
  styleUrl: './listings.css',
})
export class Listings {
  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(Auth);
  protected readonly theme = inject(Theme);
  protected readonly districts = DISTRICTS;
  protected readonly types = PROPERTY_TYPES;

  protected readonly q = signal('');
  protected readonly district = signal('');
  protected readonly type = signal('');
  protected readonly purpose = signal('');
  protected readonly status = signal('');
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Listing | null>(null);

  protected readonly leadCounts = computed(() => {
    const m = new Map<string, number>();
    for (const l of this.store.leads())
      if (l.listingId) m.set(l.listingId, (m.get(l.listingId) ?? 0) + 1);
    return m;
  });

  protected readonly filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.store
      .listings()
      .filter((l) => !this.district() || l.district === this.district())
      .filter((l) => !this.type() || l.type === this.type())
      .filter((l) => !this.purpose() || l.purpose === this.purpose())
      .filter((l) => !this.status() || l.status === this.status())
      .filter(
        (l) =>
          !q ||
          l.ref.toLowerCase().includes(q) ||
          l.compound.toLowerCase().includes(q) ||
          l.compoundAr.includes(q) ||
          l.title.toLowerCase().includes(q) ||
          l.titleAr.includes(q),
      );
  });

  protected readonly available = computed(
    () => this.store.listings().filter((l) => l.status === 'available').length,
  );

  protected add(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  protected edit(l: Listing): void {
    this.editing.set(l);
    this.formOpen.set(true);
  }

  protected clear(): void {
    this.q.set('');
    this.district.set('');
    this.type.set('');
    this.purpose.set('');
    this.status.set('');
  }
}
