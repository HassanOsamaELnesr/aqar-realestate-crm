import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CrmStore } from '../../core/crm.store';
import { fillTemplate } from '../../core/domain';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { DISTRICTS, type District } from '../../core/models';
import { Theme } from '../../core/theme.service';
import { Logo } from '../../shared/brand';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-onboarding',
  imports: [FormsModule, TPipe, Logo, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './onboarding.html',
  styleUrl: './onboarding.css',
})
export class Onboarding {
  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(Theme);
  private readonly router = inject(Router);
  protected readonly districts = DISTRICTS;
  protected readonly step = signal(1);
  protected readonly busy = signal(false);

  protected readonly name = signal('');
  protected readonly city = signal('Cairo');
  protected readonly commission = signal(2.5);
  protected readonly picked = signal<District[]>(['new-cairo', 'sheikh-zayed']);
  protected readonly tplEn = signal('');
  protected readonly tplAr = signal('');

  protected readonly preview = computed(() =>
    fillTemplate(this.i18n.isAr() ? this.tplAr() : this.tplEn(), {
      name: this.i18n.isAr() ? 'دينا' : 'Dina',
      agent: this.i18n.isAr() ? 'ياسمين' : 'Yasmin',
      listing: this.i18n.isAr() ? 'شقة في ميفيدا (AQ-1042)' : 'Apartment in Mivida (AQ-1042)',
    }),
  );

  constructor() {
    this.store.load().then(() => {
      const b = this.store.brokerage();
      if (!b) return;
      this.name.set(b.name);
      this.tplEn.set(b.whatsappTemplate.replace('Dar El Nil Properties', b.name));
      this.tplAr.set(b.whatsappTemplateAr.replace('دار النيل للعقارات', b.nameAr));
    });
  }

  protected toggle(d: District): void {
    this.picked.update((list) => (list.includes(d) ? list.filter((x) => x !== d) : [...list, d]));
  }

  async finish(): Promise<void> {
    this.busy.set(true);
    try {
      await this.store.updateBrokerage({
        name: this.name(),
        city: this.city(),
        commissionPct: Number(this.commission()),
        districts: this.picked(),
        whatsappTemplate: this.tplEn(),
        whatsappTemplateAr: this.tplAr(),
        onboarded: true,
      });
      this.router.navigateByUrl('/app');
    } finally {
      this.busy.set(false);
    }
  }
}
