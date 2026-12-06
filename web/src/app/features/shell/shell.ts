import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { Theme } from '../../core/theme.service';
import { Avatar, Logo } from '../../shared/brand';
import { Icon } from '../../shared/icon';
import { ErrorState } from '../../shared/ui';

interface NavItem {
  path: string;
  icon: string;
  key: string;
  exact?: boolean;
  admin?: boolean;
  badge?: () => number;
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo, Avatar, TPipe, ErrorState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  protected readonly auth = inject(Auth);
  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(Theme);
  private readonly router = inject(Router);
  protected readonly menuOpen = signal(false);
  protected readonly current = signal('');

  protected readonly nav: NavItem[] = [
    { path: '/app', icon: 'overview', key: 'nav.overview', exact: true },
    { path: '/app/pipeline', icon: 'pipeline', key: 'nav.pipeline' },
    {
      path: '/app/leads',
      icon: 'leads',
      key: 'nav.leads',
      badge: () => this.store.overdue().length,
    },
    { path: '/app/listings', icon: 'listings', key: 'nav.listings' },
    { path: '/app/viewings', icon: 'viewings', key: 'nav.viewings' },
    { path: '/app/team', icon: 'team', key: 'nav.team', admin: true },
    { path: '/app/settings', icon: 'settings', key: 'nav.settings' },
  ];
  protected readonly visibleNav = computed(() =>
    this.nav.filter((n) => !n.admin || this.auth.isAdmin()),
  );
  protected readonly brokerageName = computed(() => {
    const b = this.store.brokerage();
    return b ? (this.i18n.isAr() ? b.nameAr : b.name) : '';
  });
  protected readonly currentTitle = computed(() => {
    const url = this.current();
    const hit = [...this.nav]
      .reverse()
      .find((n) => (n.exact ? url === n.path : url.startsWith(n.path)));
    return hit ? this.i18n.t(hit.key) : '';
  });

  constructor() {
    this.store.load().catch(() => undefined);
    this.current.set(this.router.url.split('?')[0]);
    this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) {
        this.current.set(e.urlAfterRedirects.split('?')[0]);
        this.menuOpen.set(false);
      }
    });
  }

  protected retry(): void {
    this.store.load(true).catch(() => undefined);
  }

  protected logout(): void {
    this.auth.logout();
    this.store.clear();
    this.router.navigateByUrl('/login');
  }
}
