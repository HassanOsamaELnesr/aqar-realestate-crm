import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import type { Viewing, ViewingStatus } from '../../core/models';
import { Toasts } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { ViewingForm } from './viewing-form';

const DAY = 86_400_000;

/** Egyptian work weeks start on Saturday. */
export function weekStart(t: number): Date {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  return d;
}

@Component({
  selector: 'app-viewings',
  imports: [RouterLink, TPipe, Icon, ViewingForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './viewings.html',
  styleUrl: './viewings.css',
})
export class Viewings {
  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(Auth);
  private readonly toasts = inject(Toasts);
  protected readonly offset = signal(0);
  protected readonly formOpen = signal(false);
  protected readonly todayKey = new Date().toDateString();

  protected readonly days = computed(() => {
    const start = weekStart(Date.now()).getTime() + this.offset() * 7 * DAY;
    const all = this.store.viewings().filter((v) => v.status !== 'cancelled');
    return Array.from({ length: 7 }, (_, i) => {
      const from = start + i * DAY;
      const date = new Date(from);
      return {
        date,
        key: date.toDateString(),
        items: all
          .filter((v) => {
            const t = Date.parse(v.at);
            return t >= from && t < from + DAY;
          })
          .sort((a, b) => Date.parse(a.at) - Date.parse(b.at)),
      };
    });
  });

  protected readonly weekCount = computed(() =>
    this.days().reduce((s, d) => s + d.items.length, 0),
  );
  protected readonly range = computed(() => {
    const d = this.days();
    return `${this.i18n.date(d[0].date)} – ${this.i18n.date(d[6].date, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  });

  protected isPast(v: Viewing): boolean {
    return Date.parse(v.at) < Date.now();
  }

  async mark(v: Viewing, status: ViewingStatus): Promise<void> {
    try {
      await this.store.updateViewing(v.id, { status });
      this.toasts.show(this.i18n.t('viewings.updated'));
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    }
  }
}
