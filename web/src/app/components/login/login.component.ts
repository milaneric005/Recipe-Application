import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-container">
      <h2>Login</h2>
      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <label for="usernameOrEmail">Username or email</label>
        <input id="usernameOrEmail" formControlName="usernameOrEmail" />

        <label for="password">Password</label>
        <input id="password" type="password" formControlName="password" />

        @if (error()) {
          <small class="error">{{ error() }}</small>
        }

        <button type="submit" [disabled]="form.invalid">Log in</button>
      </form>
      <p>Don't have an account? <a routerLink="/register">Register</a></p>
    </div>
  `,
  styles: [`
    .auth-container { max-width: 380px; margin: 60px auto; padding: 24px; border: 1px solid #ddd; border-radius: 8px; }
    form { display: flex; flex-direction: column; gap: 6px; }
    label { margin-top: 10px; font-weight: 600; }
    input { padding: 8px; border: 1px solid #bbb; border-radius: 4px; }
    button { margin-top: 16px; padding: 10px; border: none; border-radius: 4px; background: #2e7d32; color: #fff; cursor: pointer; }
    button:disabled { background: #9e9e9e; cursor: not-allowed; }
    .error { color: #c62828; }
    @media (max-width: 600px) { .auth-container { margin: 24px 16px; } }
  `],
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  error = signal('');

  form = this.fb.nonNullable.group({
    usernameOrEmail: ['', Validators.required],
    password: ['', Validators.required],
  });

  onSubmit(): void {
    if (this.form.invalid) {
      return;
    }
    this.error.set('');
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) =>
        this.error.set(err.status === 401 ? 'Invalid username/email or password.' : 'Login failed. Please try again.'),
    });
  }
}