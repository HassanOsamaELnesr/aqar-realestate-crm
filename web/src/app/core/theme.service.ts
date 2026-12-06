import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { storage } from './storage';

export type ThemePref = 'light' | 'dark' | 'system';

@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly doc = inject(DOCUMENT);
  private readonly media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(!!this.media?.matches);
  readonly pref = signal<ThemePref>((storage.get('aqar.theme') as ThemePref) || 'system');
  readonly resolved = computed(() =>
    this.pref() === 'system' ? (this.systemDark() ? 'dark' : 'light') : this.pref(),
  );

  constructor() {
    this.media?.addEventListener?.('change', (e) => this.systemDark.set(e.matches));
    effect(() => {
      this.doc.documentElement.setAttribute('data-theme', this.resolved());
      storage.set('aqar.theme', this.pref());
    });
  }

  toggle(): void {
    this.pref.set(this.resolved() === 'dark' ? 'light' : 'dark');
  }
}
