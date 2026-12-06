import {
  CdkDrag,
  CdkDragDrop,
  CdkDragPlaceholder,
  CdkDropList,
  CdkDropListGroup,
} from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { isOverdue } from '../../core/domain';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { OPEN_STAGES, STAGES, type Lead, type LeadStage } from '../../core/models';
import { Toasts } from '../../core/toast.service';
import { Avatar } from '../../shared/brand';

@Component({
  selector: 'app-pipeline',
  imports: [CdkDropListGroup, CdkDropList, CdkDrag, CdkDragPlaceholder, RouterLink, TPipe, Avatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pipeline.html',
  styleUrl: './pipeline.css',
})
export class Pipeline {
  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(Auth);
  private readonly toasts = inject(Toasts);
  protected readonly showClosed = signal(false);
  protected readonly allStages = STAGES;

  protected readonly columns = computed(() => {
    const stages = this.showClosed() ? STAGES : OPEN_STAGES;
    const leads = this.store.leads();
    return stages.map((stage) => {
      const items = leads
        .filter((l) => l.stage === stage)
        .sort(
          (a, b) =>
            Date.parse(b.lastContactAt ?? b.createdAt) - Date.parse(a.lastContactAt ?? a.createdAt),
        );
      return { stage, items, value: items.reduce((s, l) => s + l.value, 0) };
    });
  });

  protected readonly openTotal = computed(() => {
    const open = this.store.leads().filter((l) => OPEN_STAGES.includes(l.stage));
    return { count: open.length, value: open.reduce((s, l) => s + l.value, 0) };
  });

  protected overdue(l: Lead): boolean {
    return isOverdue(l);
  }

  protected listingLabel(l: Lead): string {
    const li = l.listingId ? this.store.listingsById().get(l.listingId) : undefined;
    return li
      ? `${this.store.compoundName(li)} · ${this.i18n.t('types.' + li.type)}`
      : this.i18n.t('districts.' + (l.district ?? 'new-cairo'));
  }

  async drop(e: CdkDragDrop<LeadStage, LeadStage, Lead>): Promise<void> {
    if (e.previousContainer === e.container) return;
    await this.move(e.item.data, e.container.data);
  }

  async move(lead: Lead, stage: LeadStage): Promise<void> {
    if (lead.stage === stage) return;
    try {
      await this.store.updateLead(lead.id, { stage });
      this.toasts.show(
        this.i18n.t('pipeline.moved', { name: lead.name, stage: this.i18n.t('stages.' + stage) }),
      );
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    }
  }
}
