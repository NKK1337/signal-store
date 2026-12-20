import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthStore } from '../store/auth.store';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <main class="wrap">
      <form class="card" [formGroup]="form" (ngSubmit)="submit()">
        <h1>შესვლა</h1>
        <p class="muted">სამზარეულოს პანელი</p>

        @if (auth.error(); as err) {
          <div class="err" role="alert">{{ err }}</div>
        }

        <label>
          მეილი
          <input type="email" formControlName="email" autocomplete="username" />
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <small class="err-text">შეიყვანეთ სწორი მეილი</small>
          }
        </label>

        <label>
          პაროლი
          <input type="password" formControlName="password" autocomplete="current-password" />
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <small class="err-text">პაროლი სავალდებულოა</small>
          }
        </label>

        <button type="submit" [disabled]="auth.loading()">
          {{ auth.loading() ? 'შესვლა...' : 'შესვლა' }}
        </button>
      </form>
    </main>
  `,
  styles: `
    .wrap { min-height: 100vh; display: grid; place-items: center; padding: 16px; }
    .card { width: min(400px, 100%); background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 28px; display: grid; gap: 14px; }
    h1 { margin: 0; font-size: 26px; }
    .muted { margin: -8px 0 4px; color: var(--muted); }
    label { display: grid; gap: 6px; font-size: 13px; color: var(--muted); }
    .err { background: #ef444418; color: #b91c1c; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .err-text { color: #b91c1c; }
  `,
})
export class LoginComponent {
  readonly auth = inject(AuthStore);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.auth.login(this.form.getRawValue());
  }
}
