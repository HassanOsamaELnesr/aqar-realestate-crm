import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { fillTemplate } from '../../core/domain';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { Theme, type ThemePref } from '../../core/theme.service';
import { Toasts } from '../../core/toast.service';
import { Avatar } from '../../shared/brand';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-settings',
  imports: [FormsModule, RouterLink, TPipe, Icon, Avatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings {
  protected readonly store = inject(CrmStore);
  protected readonly auth = inject(Auth);
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(Theme);
  private readonly toasts = inject(Toasts);
  protected readonly themes: ThemePref[] = ['light', 'dark', 'system'];

  protected readonly name = signal('');
  protected readonly phone = signal('');
  protected readonly bName = signal('');
  protected readonly bNameAr = signal('');
  protected readonly commission = signal(2.5);
  protected readonly tplEn = signal('');
  protected readonly tplAr = signal('');
  protected readonly saving = signal<string | null>(null);

  protected readonly preview = computed(() =>
    fillTemplate(this.i18n.isAr() ? this.tplAr() : this.tplEn(), {
      name: this.i18n.isAr() ? 'دينا' : 'Dina',
      agent:
        (this.i18n.isAr() ? this.auth.user()?.nameAr : this.auth.user()?.name)?.split(' ')[0] ?? '',
      listing: this.i18n.isAr() ? 'شقة في ميفيدا (AQ-1042)' : 'Apartment in Mivida (AQ-1042)',
    }),
  );

  constructor() {
    effect(() => {
      const u = this.auth.user();
      const b = this.store.brokerage();
      if (u) {
        this.name.set(u.name);
        this.phone.set('0' + (u.phone || '').slice(2));
      }
      if (b) {
        this.bName.set(b.name);
        this.bNameAr.set(b.nameAr);
        this.commission.set(b.commissionPct);
        this.tplEn.set(b.whatsappTemplate);
        this.tplAr.set(b.whatsappTemplateAr);
      }
    });
  }

  async saveProfile(): Promise<void> {
    const u = this.auth.user();
    if (!u) return;
    this.saving.set('profile');
    try {
      const updated = await this.store.updateUser(u.id, { name: this.name() });
      this.auth.updateUser(updated);
      this.toasts.show(this.i18n.t('common.updated'));
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    } finally {
      this.saving.set(null);
    }
  }

  async saveBrokerage(section: string): Promise<void> {
    this.saving.set(section);
    try {
      await this.store.updateBrokerage({
        name: this.bName(),
        nameAr: this.bNameAr(),
        commissionPct: Number(this.commission()),
        whatsappTemplate: this.tplEn(),
        whatsappTemplateAr: this.tplAr(),
      });
      this.toasts.show(this.i18n.t('common.updated'));
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    } finally {
      this.saving.set(null);
    }
  }

  async reset(): Promise<void> {
    await this.store.resetDemo();
    this.toasts.show(this.i18n.t('settings.resetDone'));
  }
}
