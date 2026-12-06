import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { OPEN_STAGES } from '../../core/models';
import { Avatar } from '../../shared/brand';
import { Icon } from '../../shared/icon';
import { BarChart, EmptyState, HBars } from '../../shared/ui';
import { LeadForm } from '../leads/lead-form';

@Component({
  selector: 'app-overview',
  imports: [RouterLink, TPipe, Icon, Avatar, BarChart, HBars, EmptyState, LeadForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './overview.html',
  styleUrl: './overview.css',
})
export class Overview {
  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(Auth);
  protected readonly newLeadOpen = signal(false);

  protected readonly s = this.store.stats;

  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    const part = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
    const u = this.auth.user();
    const first = u ? (this.i18n.isAr() ? u.nameAr : u.name).split(' ')[0] : '';
    return this.i18n.t(`overview.greeting.${part}`, { name: first });
  });

  protected readonly openCount = computed(
    () => this.store.leads().filter((l) => OPEN_STAGES.includes(l.stage)).length,
  );

  protected readonly newDelta = computed(() => {
    const { newLeads30d: a, newLeadsPrev30d: b } = this.s();
    if (!b) return '+' + this.i18n.num(a);
    const pct = Math.round(((a - b) / b) * 100);
    return (pct >= 0 ? '+' : '−') + this.i18n.num(Math.abs(pct)) + '%';
  });

  protected readonly monthly = computed(() =>
    this.s().monthlyWon.map((m) => ({
      key: m.month,
      label: this.i18n.date(m.month + '-01T12:00:00', { month: 'short' }),
      value: m.value,
    })),
  );

  protected readonly sources = computed(() =>
    this.s().bySource.map((x) => ({
      key: x.source,
      label: this.i18n.t('sources.' + x.source),
      value: x.count,
    })),
  );

  protected readonly stageRows = computed(() => {
    const rows = this.s().byStage.filter((x) => OPEN_STAGES.includes(x.stage));
    const total = Math.max(
      1,
      rows.reduce((a, r) => a + r.value, 0),
    );
    return rows.map((r) => ({ ...r, pct: (r.value / total) * 100 }));
  });

  protected readonly due = computed(() => this.store.overdue().slice(0, 5));

  protected readonly upcoming = computed(() => {
    const now = Date.now();
    return this.store
      .viewings()
      .filter((v) => v.status === 'scheduled' && Date.parse(v.at) >= now - 3_600_000)
      .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
      .slice(0, 4);
  });

  protected readonly board = computed(() => this.s().leaderboard.slice(0, 5));
}
