import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n.service';
import type { LeadStage } from '../core/models';
import { Toasts } from '../core/toast.service';
import { Icon } from './icon';

/**
 * Modal sheet built on native <dialog>: focus trap, Esc to close and inert background for free.
 * side="center" is a dialog, side="end" a drawer from the inline-end edge.
 */
@Component({
  selector: 'app-sheet',
  imports: [Icon, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Backdrop click closes; Esc is handled natively by <dialog>. -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <dialog
      #dlg
      [class]="'sheet ' + side()"
      [attr.aria-labelledby]="'sheet-' + uid"
      (close)="open.set(false)"
      (click)="backdrop($event)"
    >
      <div class="inner">
        <header class="head">
          <h2 [id]="'sheet-' + uid">{{ heading() }}</h2>
          <button
            type="button"
            class="icon-btn"
            (click)="open.set(false)"
            [attr.aria-label]="'common.close' | t"
          >
            <app-icon name="close" />
          </button>
        </header>
        <div class="body"><ng-content /></div>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      border: 0;
      padding: 0;
      background: var(--raised);
      color: var(--ink);
      box-shadow: var(--shadow-float);
      max-height: 100dvh;
    }
    dialog::backdrop {
      background: var(--scrim);
      animation: fade 200ms var(--ease);
    }
    .center {
      width: min(560px, calc(100vw - 32px));
      border-radius: var(--radius);
      margin: auto;
      max-height: calc(100dvh - 48px);
    }
    .center[open] {
      animation: pop 260ms var(--ease);
    }
    .end {
      margin: 0;
      margin-inline-start: auto;
      height: 100dvh;
      max-height: 100dvh;
      width: min(620px, 100vw);
      border-radius: 0;
    }
    .end[open] {
      animation: slide 320ms var(--ease);
    }
    :host-context([dir='rtl']) .end[open] {
      animation-name: slide-rtl;
    }
    .inner {
      display: flex;
      flex-direction: column;
      max-height: inherit;
      height: 100%;
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 16px 8px 24px;
      padding-inline: 24px 12px;
    }
    h2 {
      font-size: 22px;
      font-weight: 600;
      letter-spacing: -0.01em;
      margin: 0;
    }
    .body {
      padding: 8px 24px 24px;
      overflow: auto;
      flex: 1;
    }
    @keyframes pop {
      from {
        opacity: 0;
        transform: translateY(12px) scale(0.98);
      }
    }
    @keyframes slide {
      from {
        transform: translateX(40px);
        opacity: 0;
      }
    }
    @keyframes slide-rtl {
      from {
        transform: translateX(-40px);
        opacity: 0;
      }
    }
  `,
})
export class Sheet {
  private static seq = 0;
  protected readonly uid = ++Sheet.seq;
  readonly open = model(false);
  readonly heading = input('');
  readonly side = input<'center' | 'end'>('center');
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    effect(() => {
      const d = this.dlg().nativeElement;
      if (this.open() && !d.open) d.showModal();
      if (!this.open() && d.open) d.close();
    });
  }

  protected backdrop(e: MouseEvent): void {
    if (e.target === this.dlg().nativeElement) this.open.set(false);
  }
}

@Component({
  selector: 'app-toaster',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap" role="status" aria-live="polite">
      @for (t of toasts.items(); track t.id) {
        <div class="toast" [class.error]="t.tone === 'error'">
          <app-icon [name]="t.tone === 'error' ? 'warning' : 'check'" [size]="18" />
          <span>{{ t.text }}</span>
        </div>
      }
    </div>
  `,
  styles: `
    .wrap {
      position: fixed;
      inset-block-end: 20px;
      inset-inline-end: 20px;
      z-index: 60;
      display: grid;
      gap: 8px;
      max-width: min(420px, calc(100vw - 40px));
    }
    .toast {
      display: flex;
      gap: 10px;
      align-items: center;
      padding: 12px 16px;
      border-radius: var(--radius);
      background: var(--ink);
      color: var(--bg);
      box-shadow: var(--shadow-float);
      font-size: 15px;
      animation: toast-in 320ms var(--ease);
    }
    .toast.error {
      background: var(--lost);
      color: #fff;
    }
    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(12px);
      }
    }
  `,
})
export class Toaster {
  protected readonly toasts = inject(Toasts);
}

@Component({
  selector: 'app-stage-badge',
  imports: [TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="cls()"
    ><span class="dot"></span>{{ 'stages.' + stage() | t }}</span
  >`,
  styles: `
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 9px;
      background: currentColor;
      opacity: 0.8;
    }
  `,
})
export class StageBadge {
  readonly stage = input.required<LeadStage>();
  protected readonly cls = computed(() => {
    const s = this.stage();
    return (
      'badge ' +
      (s === 'won'
        ? 'badge-won'
        : s === 'lost'
          ? 'badge-lost'
          : s === 'negotiation' || s === 'viewing'
            ? 'badge-accent'
            : '')
    );
  });
}

@Component({
  selector: 'app-empty',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty rise">
      <span class="mark"><app-icon [name]="icon()" [size]="24" /></span>
      <h3>{{ heading() }}</h3>
      <p>{{ body() }}</p>
      <ng-content />
    </div>
  `,
  styles: `
    .empty {
      display: grid;
      justify-items: center;
      text-align: center;
      gap: 8px;
      padding: 56px 24px;
    }
    .mark {
      display: grid;
      place-items: center;
      width: 56px;
      height: 56px;
      border-radius: 999px;
      background: var(--tint);
      color: var(--tint-ink);
      margin-bottom: 8px;
    }
    h3 {
      font-size: 20px;
      font-weight: 600;
      margin: 0;
      letter-spacing: -0.01em;
    }
    p {
      margin: 0 0 8px;
      color: var(--muted);
      max-width: 44ch;
    }
  `,
})
export class EmptyState {
  readonly icon = input('inbox');
  readonly heading = input('');
  readonly body = input('');
}

@Component({
  selector: 'app-error-state',
  imports: [Icon, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="err" role="alert">
      <app-icon name="warning" [size]="24" />
      <div>
        <h3>{{ 'common.errorTitle' | t }}</h3>
        <p>{{ 'common.errorBody' | t }}</p>
      </div>
      <button class="btn btn-quiet" type="button" (click)="retry.emit()">
        {{ 'common.retry' | t }}
      </button>
    </div>
  `,
  styles: `
    .err {
      display: flex;
      gap: 16px;
      align-items: center;
      flex-wrap: wrap;
      padding: 20px 24px;
      background: var(--lost-bg);
      color: var(--lost);
      border-radius: var(--radius);
    }
    h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 600;
    }
    p {
      margin: 2px 0 0;
      color: var(--ink);
    }
    div {
      flex: 1;
      min-width: 200px;
    }
  `,
})
export class ErrorState {
  readonly retry = output<void>();
}

/** Vertical bars, one series, labelled. Used for "closed value by month". */
@Component({
  selector: 'app-bar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="chart" [attr.aria-label]="label()">
      <div class="plot" role="list">
        @for (d of bars(); track d.key; let i = $index) {
          <div class="col" role="listitem" [attr.aria-label]="d.label + ': ' + d.valueLabel">
            <span class="v">{{ d.valueLabel }}</span>
            <span
              class="bar"
              [class.last]="i === bars().length - 1"
              [style.height.%]="d.pct"
              [style.animation-delay.ms]="i * 50"
            ></span>
            <span class="k">{{ d.label }}</span>
          </div>
        }
      </div>
    </figure>
  `,
  styles: `
    .chart {
      margin: 0;
    }
    .plot {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: 1fr;
      gap: clamp(8px, 2vw, 20px);
      height: 240px;
      align-items: end;
    }
    .col {
      display: grid;
      grid-template-rows: auto 1fr auto;
      height: 100%;
      align-items: end;
      justify-items: stretch;
      gap: 8px;
    }
    .bar {
      display: block;
      background: var(--tint);
      border-radius: 4px 4px 0 0;
      min-height: 3px;
      transform-origin: bottom;
      animation: grow 700ms var(--ease) both;
    }
    .bar.last {
      background: var(--accent);
    }
    .v {
      font-size: 13px;
      font-weight: 600;
      text-align: center;
      font-variant-numeric: tabular-nums;
      align-self: end;
    }
    .k {
      font-size: 13px;
      color: var(--muted);
      text-align: center;
    }
    @keyframes grow {
      from {
        transform: scaleY(0);
      }
    }
  `,
})
export class BarChart {
  private readonly i18n = inject(I18n);
  readonly data = input.required<{ key: string; label: string; value: number }[]>();
  readonly label = input('');
  protected readonly bars = computed(() => {
    const max = Math.max(1, ...this.data().map((d) => d.value));
    return this.data().map((d) => ({
      ...d,
      pct: (d.value / max) * 100,
      valueLabel: d.value ? this.i18n.compact(d.value) : '0',
    }));
  });
}

/** Horizontal ranked bars with values — "where leads come from". */
@Component({
  selector: 'app-hbars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="hb">
      @for (d of rows(); track d.key; let i = $index) {
        <li>
          <span class="name">{{ d.label }}</span>
          <span class="track"
            ><span
              class="fill"
              [class.top]="i === 0"
              [style.width.%]="d.pct"
              [style.animation-delay.ms]="i * 60"
            ></span
          ></span>
          <span class="val">{{ d.value }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    .hb {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 12px;
    }
    li {
      display: grid;
      grid-template-columns: minmax(110px, 9rem) 1fr 2.5rem;
      align-items: center;
      gap: 12px;
      font-size: 14px;
    }
    .name {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .track {
      height: 10px;
      background: var(--surface);
      border-radius: 99px;
      overflow: hidden;
    }
    .fill {
      display: block;
      height: 100%;
      background: var(--tint-ink);
      opacity: 0.55;
      border-radius: 99px;
      transform-origin: left;
      animation: grow-x 700ms var(--ease) both;
    }
    .fill.top {
      background: var(--accent);
      opacity: 1;
    }
    .val {
      text-align: end;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    :host-context([dir='rtl']) .fill {
      transform-origin: right;
    }
    @keyframes grow-x {
      from {
        transform: scaleX(0);
      }
    }
  `,
})
export class HBars {
  readonly data = input.required<{ key: string; label: string; value: number }[]>();
  protected readonly rows = computed(() => {
    const max = Math.max(1, ...this.data().map((d) => d.value));
    return this.data().map((d) => ({ ...d, pct: (d.value / max) * 100 }));
  });
}
