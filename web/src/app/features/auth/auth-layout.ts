import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { Theme } from '../../core/theme.service';
import { Logo } from '../../shared/brand';
import { ElevationArt } from '../../shared/elevation-art';
import { Icon } from '../../shared/icon';

/** Split auth screen: the form on the reading-start side, a stone panel with a drawn compound on the other. */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterLink, TPipe, Logo, ElevationArt, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth">
      <div class="form-side">
        <header class="top">
          <a routerLink="/" aria-label="Aqar home"><app-logo /></a>
          <span class="prefs">
            <button
              class="icon-btn"
              type="button"
              (click)="i18n.toggle()"
              [attr.aria-label]="'common.languageLabel' | t"
            >
              <app-icon name="globe" />
            </button>
            <button
              class="icon-btn"
              type="button"
              (click)="theme.toggle()"
              [attr.aria-label]="'common.theme' | t"
            >
              <app-icon [name]="theme.resolved() === 'dark' ? 'sun' : 'moon'" />
            </button>
          </span>
        </header>
        <main id="main" class="form-wrap rise"><ng-content /></main>
        <footer class="foot">{{ 'common.copyright' | t }}</footer>
      </div>
      <aside class="art-side" aria-hidden="true">
        <div class="quote">
          <p class="q-title">{{ 'auth.sideTitle' | t }}</p>
          <p class="q-body">{{ 'auth.sideBody' | t }}</p>
        </div>
        <div class="art-row">
          <app-elevation type="apartment" [seed]="1042" [dark]="theme.resolved() === 'dark'" />
          <app-elevation type="villa" [seed]="77" [dark]="theme.resolved() === 'dark'" />
          <app-elevation type="chalet" [seed]="310" [dark]="theme.resolved() === 'dark'" />
        </div>
      </aside>
    </div>
  `,
  styles: `
    .auth {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
      min-height: 100dvh;
    }
    .form-side {
      display: flex;
      flex-direction: column;
      padding: 24px clamp(16px, 5vw, 64px);
    }
    .top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .top a {
      text-decoration: none;
    }
    .prefs {
      display: flex;
      gap: 4px;
    }
    .form-wrap {
      flex: 1;
      display: grid;
      align-content: center;
      width: 100%;
      max-width: 420px;
      margin: 40px auto;
      outline: none;
    }
    .foot {
      font-size: 13px;
      color: var(--muted);
    }
    .art-side {
      background: var(--field);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: clamp(32px, 5vw, 72px);
      overflow: hidden;
    }
    .q-title {
      font-size: clamp(2rem, 1.2rem + 2.6vw, 3.5rem);
      line-height: 1.02;
      letter-spacing: -0.03em;
      margin: 0 0 16px;
      max-width: 12ch;
    }
    :host-context([dir='rtl']) .q-title {
      letter-spacing: 0;
      line-height: 1.25;
    }
    .q-body {
      font-size: 18px;
      max-width: 40ch;
      margin: 0;
    }
    .art-row {
      display: grid;
      grid-template-columns: 1.3fr 1fr;
      grid-template-rows: 160px 160px;
      gap: 12px;
      margin-top: 40px;
    }
    .art-row app-elevation {
      border-radius: var(--radius);
    }
    .art-row app-elevation:first-child {
      grid-row: span 2;
    }
    @media (max-width: 900px) {
      .auth {
        grid-template-columns: 1fr;
      }
      .art-side {
        display: none;
      }
    }
  `,
})
export class AuthLayout {
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(Theme);
}
