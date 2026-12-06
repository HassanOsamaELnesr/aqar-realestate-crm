import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18n } from '../core/i18n/i18n.service';
import type { User } from '../core/models';

/** The Aqar mark: a stone block with an arched doorway — the door a broker opens for a client. */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="logo" [class.inverse]="inverse()">
      <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="6" fill="var(--logo-bg)" />
        <path
          d="M9 26V14.5a7 7 0 0 1 14 0V26h-4.5v-10a2.5 2.5 0 0 0-5 0v10z"
          fill="var(--logo-fg)"
        />
        <rect x="6" y="25" width="20" height="2" rx="1" fill="var(--logo-fg)" />
      </svg>
      @if (wordmark()) {
        <span class="word">{{ i18n.isAr() ? 'عقار' : 'Aqar' }}</span>
      }
    </span>
  `,
  styles: `
    .logo {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      --logo-bg: var(--accent);
      --logo-fg: var(--accent-ink);
    }
    .logo.inverse {
      --logo-bg: var(--ink);
      --logo-fg: var(--bg);
    }
    .word {
      font-weight: 600;
      font-size: 20px;
      letter-spacing: -0.02em;
      color: var(--ink);
      line-height: 1;
    }
    :host-context([dir='rtl']) .word {
      letter-spacing: 0;
      font-size: 21px;
    }
  `,
})
export class Logo {
  protected readonly i18n = inject(I18n);
  readonly size = input(28);
  readonly wordmark = input(true);
  readonly inverse = input(false);
}

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="av"
    [style.width.px]="size()"
    [style.height.px]="size()"
    [style.font-size.px]="size() * 0.4"
    [style.--h]="user()?.avatarHue ?? 90"
    [attr.title]="name()"
    aria-hidden="true"
    >{{ initials() }}</span
  >`,
  styles: `
    .av {
      display: inline-grid;
      place-items: center;
      border-radius: 999px;
      flex: none;
      font-weight: 600;
      line-height: 1;
      background: hsl(var(--h) 22% 80%);
      color: hsl(var(--h) 30% 22%);
    }
    :host-context([data-theme='dark']) .av {
      background: hsl(var(--h) 16% 30%);
      color: hsl(var(--h) 30% 88%);
    }
  `,
})
export class Avatar {
  private readonly i18n = inject(I18n);
  readonly user = input<User | undefined | null>();
  readonly size = input(32);
  protected readonly name = computed(() => {
    const u = this.user();
    return u ? (this.i18n.isAr() ? u.nameAr : u.name) : '';
  });
  protected readonly initials = computed(() =>
    this.name()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join(this.i18n.isAr() ? ' ' : '')
      .toUpperCase(),
  );
}
