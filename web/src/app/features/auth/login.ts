import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { AuthLayout } from './auth-layout';

@Component({
  selector: 'app-login',
  imports: [AuthLayout, ReactiveFormsModule, RouterLink, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout>
      <h1 class="title">{{ 'auth.signInTitle' | t }}</h1>
      <p class="sub">{{ 'auth.signInSub' | t }}</p>

      <div class="demo">
        <span class="label">{{ 'auth.demoTitle' | t }}</span>
        <div class="demo-row">
          <button type="button" class="btn btn-quiet" (click)="fill('demo@demo.com')">
            {{ 'auth.useDemo' | t: { who: ('auth.demoOwner' | t) } }}
          </button>
          <button type="button" class="btn btn-quiet" (click)="fill('agent@demo.com')">
            {{ 'auth.useDemo' | t: { who: ('auth.demoAgent' | t) } }}
          </button>
        </div>
        <span class="hint ltr">demo&#64;demo.com · agent&#64;demo.com — demo1234</span>
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="form">
        <label class="field">
          <span>{{ 'auth.email' | t }}</span>
          <input class="input ltr" type="email" formControlName="email" autocomplete="username" />
        </label>
        <label class="field">
          <span>{{ 'auth.password' | t }}</span>
          <input
            class="input ltr"
            type="password"
            formControlName="password"
            autocomplete="current-password"
          />
        </label>
        @if (error()) {
          <p class="error-text" role="alert">{{ error() }}</p>
        }
        <button class="btn btn-primary full" type="submit" [disabled]="busy()">
          {{ (busy() ? 'auth.signingIn' : 'auth.signIn') | t }}
        </button>
      </form>
      <p class="switch">
        {{ 'auth.noAccount' | t }} <a routerLink="/signup">{{ 'auth.createOne' | t }}</a>
      </p>
    </app-auth-layout>
  `,
  styleUrl: './auth.css',
})
export class Login {
  readonly next = input<string>();
  private readonly auth = inject(Auth);
  private readonly store = inject(CrmStore);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['demo@demo.com', [Validators.required, Validators.email]],
    password: ['demo1234', Validators.required],
  });

  protected fill(email: string): void {
    this.form.setValue({ email, password: 'demo1234' });
    this.submit();
  }

  async submit(): Promise<void> {
    if (this.form.invalid) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const { email, password } = this.form.getRawValue();
      await this.auth.login(email, password);
      this.store.clear();
      const next = this.next();
      this.router.navigateByUrl(next && next.startsWith('/app') ? next : '/app');
    } catch {
      this.error.set(this.i18n.t('auth.invalid'));
    } finally {
      this.busy.set(false);
    }
  }
}
