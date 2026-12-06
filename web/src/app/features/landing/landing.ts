import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/auth.service';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import type { LeadStage } from '../../core/models';
import { Theme } from '../../core/theme.service';
import { Logo } from '../../shared/brand';
import { ElevationArt } from '../../shared/elevation-art';
import { Icon } from '../../shared/icon';

type Output = 'lead' | 'wa' | 'viewing' | 'sheet';
type Plan = 'starter' | 'growth' | 'brokerage';

const HERO_STAGES: LeadStage[] = ['new', 'contacted', 'viewing', 'negotiation', 'won'];
const PRICES: Record<Plan, { egp: number; usd: number }> = {
  starter: { egp: 1490, usd: 29 },
  growth: { egp: 3990, usd: 79 },
  brokerage: { egp: 8990, usd: 179 },
};

@Component({
  selector: 'app-landing',
  imports: [RouterLink, FormsModule, TPipe, Logo, Icon, ElevationArt],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class Landing {
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(Theme);
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  // ── Hero: the live lead card ───────────────────────────────
  protected readonly heroStages = HERO_STAGES;
  protected readonly heroIdx = signal(0);
  protected readonly heroStage = computed(() => HERO_STAGES[this.heroIdx()]);
  protected readonly heroNext = computed(() => HERO_STAGES[this.heroIdx() + 1] ?? null);
  /** Pipeline value of the demo brokerage before/after Dina's deal closes. */
  protected readonly heroPipeline = computed(() =>
    this.heroStage() === 'won' ? 146_350_000 : 158_750_000,
  );
  protected readonly heroWon = computed(() => (this.heroStage() === 'won' ? 12_400_000 : 0));

  protected advance(): void {
    if (this.heroNext()) this.heroIdx.update((i) => i + 1);
    else this.heroIdx.set(0);
  }

  // ── Showcase ───────────────────────────────────────────────
  protected readonly outputs: Output[] = ['lead', 'wa', 'viewing', 'sheet'];
  protected readonly outputKey: Record<Output, string> = {
    lead: 'landing.outLead',
    wa: 'landing.outWa',
    viewing: 'landing.outViewing',
    sheet: 'landing.outSheet',
  };
  protected readonly output = signal<Output>('lead');

  // ── Features: the role toggle ──────────────────────────────
  protected readonly roleView = signal<'agent' | 'admin'>('agent');

  protected readonly weekDays = [
    { en: 'Sat', ar: 'سبت', slots: [true, true, true] },
    { en: 'Sun', ar: 'أحد', slots: [true] },
    { en: 'Mon', ar: 'اثنين', slots: [false, false] },
    { en: 'Tue', ar: 'ثلاثاء', slots: [false, false, false] },
    { en: 'Wed', ar: 'أربعاء', slots: [false] },
  ];

  // ── Pricing ────────────────────────────────────────────────
  protected readonly plans: Plan[] = ['starter', 'growth', 'brokerage'];
  protected readonly planKey: Record<Plan, string> = {
    starter: 'landing.pStarter',
    growth: 'landing.pGrowth',
    brokerage: 'landing.pBrokerage',
  };
  protected readonly planBody: Record<Plan, string> = {
    starter: 'landing.pStarterBody',
    growth: 'landing.pGrowthBody',
    brokerage: 'landing.pBrokerageBody',
  };
  protected readonly plan = signal<Plan>('growth');
  protected readonly currency = signal<'egp' | 'usd'>('egp');
  protected readonly yearly = signal(false);
  protected readonly price = computed(() => {
    const base = PRICES[this.plan()][this.currency()];
    const monthly = this.yearly() ? Math.round((base * 10) / 12) : base;
    return this.currency() === 'usd' ? `$${this.i18n.num(monthly)}` : this.i18n.num(monthly);
  });

  // ── FAQ ────────────────────────────────────────────────────
  protected readonly faqs = [1, 2, 3, 4, 5, 6, 7];

  // ── CTA dialog ─────────────────────────────────────────────
  protected readonly brokerageName = signal('');
  protected readonly teamSize = signal<'solo' | 'team'>('team');

  protected startTrial(): void {
    const name = this.brokerageName().trim() || this.i18n.t('landing.ctaExample');
    this.router.navigate(['/signup'], { queryParams: { brokerage: name } });
  }

  protected readonly menuOpen = signal(false);

  constructor() {
    afterNextRender(() => this.reveal());
  }

  /** Scroll-triggered entrances (browser only; content stays visible without JS). */
  private reveal(): void {
    const root = this.host.nativeElement as HTMLElement;
    document.documentElement.classList.add('js');
    const els = root.querySelectorAll<HTMLElement>('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    els.forEach((e) => io.observe(e));
    this.destroyRef.onDestroy(() => io.disconnect());
  }
}
