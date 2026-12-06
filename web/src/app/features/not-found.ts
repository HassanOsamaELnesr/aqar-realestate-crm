import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n.service';
import { Logo } from '../shared/brand';
import { ElevationArt } from '../shared/elevation-art';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, TPipe, Logo, ElevationArt],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main id="main" class="nf">
      <a routerLink="/" class="logo"><app-logo /></a>
      <div class="body rise">
        <p class="code num">404</p>
        <h1>{{ 'notFound.title' | t }}</h1>
        <p>{{ 'notFound.body' | t }}</p>
        <a class="btn btn-primary" routerLink="/">{{ 'notFound.home' | t }}</a>
      </div>
      <app-elevation class="art" type="townhouse" [seed]="404" />
    </main>
  `,
  styles: `
    .nf {
      min-height: 100dvh;
      display: grid;
      grid-template-rows: auto 1fr auto;
      padding: 24px clamp(16px, 4vw, 48px) 0;
    }
    .logo {
      text-decoration: none;
    }
    .body {
      align-self: center;
      max-width: 560px;
    }
    .code {
      font-size: clamp(4rem, 2rem + 8vw, 9rem);
      line-height: 1;
      margin: 0;
      color: var(--field);
      letter-spacing: -0.04em;
    }
    h1 {
      font-size: clamp(2rem, 1.4rem + 2vw, 3rem);
      margin: 8px 0 12px;
    }
    p {
      color: var(--muted);
      font-size: 18px;
      margin: 0 0 28px;
    }
    .art {
      height: 200px;
      margin-inline: calc(-1 * clamp(16px, 4vw, 48px));
    }
  `,
})
export class NotFound {}
