import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiError } from '../../core/api/api';
import { Auth } from '../../core/auth.service';
import { CrmStore } from '../../core/crm.store';
import { I18n, TPipe } from '../../core/i18n/i18n.service';
import { AuthLayout } from './auth-layout';

@Component({
  selector: 'app-signup',
  imports: [AuthLayout, ReactiveFormsModule, RouterLink, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout>
      <h1 class="title">{{ 'auth.signUpTitle' | t }}</h1>
      <p class="sub">{{ 'auth.signUpSub' | t }}</p>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="form">
        <label class="field">
          <span>{{ 'auth.brokerage' | t }}</span>
          <input class="input" formControlName="brokerageName" autocomplete="organization" />
        </label>
        <label class="field">
          <span>{{ 'auth.name' | t }}</span>
          <input class="input" formControlName="name" autocomplete="name" />
        </label>
        <label class="field">
          <span>{{ 'auth.email' | t }}</span>
          <input class="input ltr" type="email" formControlName="email" autocomplete="email" />
        </label>
        <label class="field">
          <span>{{ 'auth.password' | t }}</span>
          <input
            class="input ltr"
            type="password"
            formControlName="password"
            autocomplete="new-password"
            aria-describedby="pw-hint"
          />
          <span class="hint" id="pw-hint">{{ 'auth.passwordHint' | t }}</span>
        </label>
        @if (error()) {
          <p class="error-text" role="alert">{{ error() }}</p>
        }
        <button class="btn btn-primary full" type="submit" [disabled]="busy() || form.invalid">
          {{ (busy() ? 'auth.creating' : 'auth.create') | t }}
        </button>
      </form>
      <p class="switch">
        {{ 'auth.haveAccount' | t }} <a routerLink="/login">{{ 'auth.signIn' | t }}</a>
      </p>
    </app-auth-layout>
  `,
  styleUrl: './auth.css',
})
export class Signup implements OnInit {
  /** Pre-filled from the landing page's "Name your brokerage" dialog. */
  readonly brokerage = input<string>();
  private readonly auth = inject(Auth);
  private readonly store = inject(CrmStore);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    brokerageName: ['', Validators.required],
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  ngOnInit(): void {
    const b = this.brokerage();
    if (b) this.form.patchValue({ brokerageName: b });
  }

  async submit(): Promise<void> {
    if (this.form.invalid) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.register(this.form.getRawValue());
      this.store.clear();
      this.router.navigateByUrl('/onboarding');
    } catch (e) {
      this.error.set(
        e instanceof ApiError && e.status === 409
          ? this.i18n.t('auth.emailTaken')
          : this.i18n.t('common.errorBody'),
      );
    } finally {
      this.busy.set(false);
    }
  }
}
