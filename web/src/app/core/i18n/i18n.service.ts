import { DOCUMENT } from '@angular/common';
import { Injectable, Pipe, PipeTransform, computed, effect, inject, signal } from '@angular/core';
import { ar } from './ar';
import { en, type Dict } from './en';
import { storage } from '../storage';

export type Lang = 'en' | 'ar';
const DICTS: Record<Lang, Dict> = { en, ar };

@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly doc = inject(DOCUMENT);
  readonly lang = signal<Lang>(this.initial());
  readonly dir = computed(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));
  readonly isAr = computed(() => this.lang() === 'ar');
  private readonly dict = computed(() => DICTS[this.lang()]);
  private readonly locale = computed(() => (this.lang() === 'ar' ? 'ar-EG' : 'en-EG'));

  constructor() {
    effect(() => {
      const lang = this.lang();
      const html = this.doc.documentElement;
      html.lang = lang;
      html.dir = this.dir();
      storage.set('aqar.lang', lang);
    });
  }

  private initial(): Lang {
    const saved = storage.get('aqar.lang');
    if (saved === 'ar' || saved === 'en') return saved;
    const nav = typeof navigator !== 'undefined' ? navigator.language : 'en';
    return nav.startsWith('ar') ? 'ar' : 'en';
  }

  toggle(): void {
    this.lang.update((l) => (l === 'en' ? 'ar' : 'en'));
  }

  /** Translate a dotted key, e.g. t('stages.new'). Params replace {name} tokens. */
  t(key: string, params?: Record<string, string | number>): string {
    let node: unknown = this.dict();
    for (const part of key.split('.')) {
      node = node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined;
    }
    let out = typeof node === 'string' ? node : key;
    if (params) {
      out = out.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
    }
    return out;
  }

  num(n: number, opts?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(this.locale(), opts).format(n);
  }

  /** 12,400,000 → "12.4M" / "12.4 مليون" */
  compact(n: number): string {
    if (Math.abs(n) >= 1_000_000) {
      return (
        this.num(n / 1_000_000, { maximumFractionDigits: n >= 100_000_000 ? 0 : 1 }) +
        this.t('common.million')
      );
    }
    if (Math.abs(n) >= 10_000)
      return this.num(n / 1_000, { maximumFractionDigits: 0 }) + this.t('common.thousand');
    return this.num(n);
  }

  money(n: number, compact = false): string {
    return `${compact ? this.compact(n) : this.num(n)} ${this.t('common.egp')}`;
  }

  date(
    iso: string | number | Date,
    opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' },
  ): string {
    return new Intl.DateTimeFormat(this.locale(), opts).format(new Date(iso));
  }

  time(iso: string | number | Date): string {
    return new Intl.DateTimeFormat(this.locale(), { hour: 'numeric', minute: '2-digit' }).format(
      new Date(iso),
    );
  }

  /** "3d ago", "in 2d", "today" — short and scannable for tables. */
  relative(iso: string | null, now = Date.now()): string {
    if (!iso) return this.t('common.none');
    const diff = Date.parse(iso) - now;
    const abs = Math.abs(diff);
    const n = (x: number) => this.num(Math.round(x));
    if (abs < 60_000) return this.t('common.justNow');
    if (diff < 0) {
      if (abs < 3_600_000) return this.t('common.minutesAgo', { n: n(abs / 60_000) });
      if (abs < 86_400_000) return this.t('common.hoursAgo', { n: n(abs / 3_600_000) });
      if (abs < 2 * 86_400_000) return this.t('common.yesterday');
      return this.t('common.daysAgo', { n: n(abs / 86_400_000) });
    }
    if (abs < 86_400_000 && new Date(iso).getDate() === new Date(now).getDate())
      return this.t('common.today');
    if (abs < 2 * 86_400_000) return this.t('common.tomorrow');
    return this.t('common.inDays', { n: n(abs / 86_400_000) });
  }
}

/** `{{ 'stages.new' | t }}` — impure so it re-renders on language change (cheap lookup). */
@Pipe({ name: 't', pure: false })
export class TPipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(key: string, params?: Record<string, string | number>): string {
    this.i18n.lang();
    return this.i18n.t(key, params);
  }
}
