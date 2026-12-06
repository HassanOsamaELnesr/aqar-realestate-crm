import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { isOverdue } from '../../core/domain';
import { STAGES, type LeadNote, type LeadStage } from '../../core/models';
import { Toasts } from '../../core/toast.service';
import { Avatar } from '../../shared/brand';
import { ElevationArt } from '../../shared/elevation-art';
import { Icon } from '../../shared/icon';
import { EmptyState } from '../../shared/ui';
import { ViewingForm } from '../viewings/viewing-form';

type LogKind = Extract<LeadNote['kind'], 'note' | 'call' | 'whatsapp'>;

@Component({
  selector: 'app-lead-detail',
  imports: [FormsModule, TPipe, Icon, Avatar, ElevationArt, EmptyState, ViewingForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lead-detail.html',
  styleUrl: './lead-detail.css',
})
export class LeadDetail {
  readonly leadId = input.required<string>();
  protected readonly store = inject(CrmStore);
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(Auth);
  private readonly toasts = inject(Toasts);
  private readonly router = inject(Router);

  protected readonly stages = STAGES;
  protected readonly lead = computed(() => this.store.leadsById().get(this.leadId()));
  protected readonly listing = computed(() => {
    const id = this.lead()?.listingId;
    return id ? this.store.listingsById().get(id) : undefined;
  });
  protected readonly agent = computed(() => this.store.usersById().get(this.lead()?.agentId ?? ''));
  protected readonly waUrl = computed(() => {
    const l = this.lead();
    return l ? this.store.whatsappFor(l, this.agent()) : '#';
  });
  protected readonly overdue = computed(() => {
    const l = this.lead();
    return !!l && isOverdue(l);
  });
  protected readonly timeline = computed(() => [...(this.lead()?.notes ?? [])].reverse());
  protected readonly viewings = computed(() =>
    this.store
      .viewings()
      .filter((v) => v.leadId === this.leadId())
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
  );

  protected readonly draft = signal('');
  protected readonly kind = signal<LogKind>('note');
  protected readonly kinds: LogKind[] = ['note', 'call', 'whatsapp'];
  protected readonly busy = signal(false);
  protected readonly viewingOpen = signal(false);

  protected phonePretty(p: string): string {
    return `0${p.slice(2, 5)} ${p.slice(5, 8)} ${p.slice(8)}`;
  }

  protected noteText(n: LeadNote): string {
    if (n.kind === 'stage')
      return this.i18n.t('lead.stageChanged', { stage: this.i18n.t('stages.' + n.body) });
    if (n.kind === 'system') {
      const m = /^Lead captured from (.+)$/.exec(n.body);
      if (m) return this.i18n.t('lead.capturedFrom', { source: this.i18n.t('sources.' + m[1]) });
      const r = /^Reassigned to (.+)$/.exec(n.body);
      if (r) return this.i18n.t('lead.reassignNote', { agent: r[1] });
    }
    if (n.kind === 'viewing') {
      const [ref, at] = n.body.split(' · ');
      return `${this.i18n.t('nav.viewings')}: ${ref}${at ? ' · ' + this.i18n.date(at, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''}`;
    }
    return n.body;
  }

  protected noteIcon(k: LeadNote['kind']): string {
    return {
      note: 'note',
      call: 'phone',
      whatsapp: 'chat',
      stage: 'flag',
      viewing: 'viewings',
      system: 'spark',
    }[k];
  }

  async setStage(stage: LeadStage): Promise<void> {
    const l = this.lead();
    if (!l || l.stage === stage) return;
    try {
      await this.store.updateLead(l.id, { stage });
      this.toasts.show(this.i18n.t('lead.stageChanged', { stage: this.i18n.t('stages.' + stage) }));
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    }
  }

  async reassign(agentId: string): Promise<void> {
    const l = this.lead();
    if (!l || !agentId || agentId === l.agentId) return;
    try {
      await this.store.updateLead(l.id, { agentId });
      this.toasts.show(this.i18n.t('lead.reassigned', { agent: this.store.userName(agentId) }));
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    }
  }

  async followUp(days: number): Promise<void> {
    const l = this.lead();
    if (!l) return;
    const d = new Date(Date.now() + days * 86_400_000);
    d.setHours(11, 0, 0, 0);
    await this.store.updateLead(l.id, { nextFollowUpAt: d.toISOString() });
    this.toasts.show(this.i18n.t('common.updated'));
  }

  /** Opening WhatsApp is the follow-up: log it on the timeline automatically. */
  async loggedWhatsapp(): Promise<void> {
    const l = this.lead();
    if (!l) return;
    await this.store.addNote(l.id, this.i18n.t('landing.heroWaLabel'), 'whatsapp');
    if (l.stage === 'new') await this.store.updateLead(l.id, { stage: 'contacted' });
    this.toasts.show(this.i18n.t('lead.waLogged'));
  }

  async addNote(): Promise<void> {
    const l = this.lead();
    const body = this.draft().trim();
    if (!l || !body) return;
    this.busy.set(true);
    try {
      await this.store.addNote(l.id, body, this.kind());
      this.draft.set('');
      this.toasts.show(this.i18n.t('lead.noteAdded'));
    } catch {
      this.toasts.show(this.i18n.t('common.errorBody'), 'error');
    } finally {
      this.busy.set(false);
    }
  }

  async remove(): Promise<void> {
    const l = this.lead();
    if (!l || !confirm(this.i18n.t('lead.confirmDelete', { name: l.name }))) return;
    await this.store.deleteLead(l.id);
    this.toasts.show(this.i18n.t('lead.deleted'));
    this.router.navigate(['/app/leads']);
  }
}
