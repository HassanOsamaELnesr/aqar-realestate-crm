import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { I18n, TPipe } from './core/i18n/i18n.service';
import { Theme } from './core/theme.service';
import { Toaster } from './shared/ui';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toaster, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip-link" href="#main">{{ 'common.skip' | t }}</a>
    <router-outlet />
    <app-toaster />
  `,
})
export class App {
  // Instantiated at boot so <html lang/dir/data-theme> are set before first paint of routes.
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(Theme);
}
