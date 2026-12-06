import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { isOverdue } from '../../core/domain';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { SOURCES, type Lead } from '../../core/models';
import { Avatar } from '../../shared/brand';
import { Icon } from '../../shared/icon';
import { EmptyState, Sheet, StageBadge } from '../../shared/ui';
import { LeadDetail } from './lead-detail';
import { LeadForm } from './lead-form';

type Tab = 'all' | 'overdue' | 'new' | 'won';

@Component({
  selector: 'app-leads',
  imports: [
    FormsModule,
    RouterLink,
    TPipe,
    Icon,
    Avatar,
    StageBadge,
    EmptyState,
    Sheet,
    LeadDetail,
    LeadForm,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './leads.html',
  styleUrl: './leads.css',
})
export class Leads {
  /** Route params / query params bound by the router. */
  readonly id = input<string>();
  readonly tab = input<Tab>();

  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected readonly sources = SOURCES;
  protected readonly q = signal('');
  protected readonly source = signal('');
  protected readonly agent = signal('');
  protected readonly activeTab = signal<Tab>('all');
  protected readonly newOpen = signal(false);
  protected readonly detailOpen = signal(false);
  protected readonly limit = signal(25);

  protected readonly tabs: Tab[] = ['all', 'overdue', 'new', 'won'];
  protected readonly tabKey: Record<Tab, string> = {
    all: 'leads.tabAll',
    overdue: 'leads.tabOverdue',
    new: 'leads.tabNew',
    won: 'leads.tabWon',
  };

  constructor() {
    effect(() => {
      const t = this.tab();
      if (t && this.tabs.includes(t)) this.activeTab.set(t);
    });
    effect(() => this.detailOpen.set(!!this.id()));
    effect(() => {
      // Closing the drawer returns to the list URL.
      if (!this.detailOpen() && this.id())
        this.router.navigate(['/app/leads'], { queryParamsHandling: 'preserve' });
    });
  }

  private match(l: Lead, tab: Tab): boolean {
    if (tab === 'overdue') return isOverdue(l);
    if (tab === 'new') return l.stage === 'new';
    if (tab === 'won') return l.stage === 'won';
    return true;
  }

  protected readonly counts = computed(() => {
    const all = this.store.leads();
    return Object.fromEntries(
      this.tabs.map((t) => [t, all.filter((l) => this.match(l, t)).length]),
    ) as Record<Tab, number>;
  });

  protected readonly filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return this.store
      .leads()
      .filter((l) => this.match(l, this.activeTab()))
      .filter((l) => !this.source() || l.source === this.source())
      .filter((l) => !this.agent() || l.agentId === this.agent())
      .filter(
        (l) =>
          !q ||
          l.name.toLowerCase().includes(q) ||
          (l.email ?? '').toLowerCase().includes(q) ||
          (qDigits.length > 2 && l.phone.includes(qDigits.replace(/^0/, ''))),
      )
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  });

  protected readonly shown = computed(() => this.filtered().slice(0, this.limit()));
  protected readonly hasFilters = computed(
    () => !!(this.q() || this.source() || this.agent() || this.activeTab() !== 'all'),
  );

  protected overdue(l: Lead): boolean {
    return isOverdue(l);
  }

  protected setTab(t: Tab): void {
    this.activeTab.set(t);
    this.limit.set(25);
    this.router.navigate([], {
      queryParams: { tab: t === 'all' ? null : t },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected clear(): void {
    this.q.set('');
    this.source.set('');
    this.agent.set('');
    this.setTab('all');
  }

  protected openLead(l: Lead): void {
    this.router.navigate(['/app/leads', l.id], { queryParamsHandling: 'preserve' });
  }
}
