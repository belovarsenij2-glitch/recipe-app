import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../shared/services/auth.service';

type TemplateRole = 'user' | 'admin';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  readonly error = signal('');
  readonly loading = signal(false);

  fillTemplate(role: TemplateRole): void {
    const credentials =
      role === 'user'
        ? { email: 'user@test.com', password: 'user123' }
        : { email: 'admin@test.com', password: 'admin123' };

    this.form.patchValue(credentials);
  }

  async submit(): Promise<void> {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');

    try {
      await this.auth.login(this.form.getRawValue());
      await this.router.navigate(['/products']);
    } catch (error) {
      this.error.set(
        error instanceof Error ? error.message : 'Не удалось войти',
      );
    } finally {
      this.loading.set(false);
    }
  }
}
