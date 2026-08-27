import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthStore } from '../../../core/store/auth.store';
import { resolveRoleHomeRoute } from '../../../core/auth/role-routes';
import { ErrorResponse } from '../../../shared/models/api-response.model';
import { LoginResponse, UserRole } from '../../../shared/models/auth.model';

/**
 * `POST /auth/login`. `tenant_slug` é opcional (staff de escopo global como
 * `platform_admin`/`support` não pertence a nenhum tenant). O caso `202`/
 * `mfa_required` nunca dispara no MVP (nenhum usuário semeado tem
 * `mfa_enabled=true`), mas o desvio de rota existe por completude de contrato.
 */
@Component({
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly authStore = inject(AuthStore);

  protected readonly hidePassword = signal(true);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
    tenantSlug: [''],
  });

  protected togglePasswordVisibility(): void {
    this.hidePassword.update((hidden) => !hidden);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.authStore.setError(null);

    const { email, password, tenantSlug } = this.form.getRawValue();
    this.authService
      .login({ email, password, tenant_slug: tenantSlug || undefined })
      .subscribe({
        next: (response) => this.handleLoginResponse(response),
        error: (error: unknown) => this.handleError(error),
      });
  }

  private handleLoginResponse(response: LoginResponse): void {
    if (response.mfa_required) {
      this.router.navigate(['/auth/mfa'], {
        state: { mfaChallengeId: response.mfa_challenge_id },
      });
      return;
    }

    this.authService.loadProfile().subscribe({
      next: (profile) => this.router.navigateByUrl(resolveRoleHomeRoute(profile.roles as UserRole[])),
      error: (error: unknown) => this.handleError(error),
    });
  }

  private handleError(error: unknown): void {
    let message = 'Não foi possível entrar. Tente novamente.';

    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        // O backend nunca revela qual campo (email ou senha) está errado.
        message = 'Credenciais inválidas.';
      } else if ((error.error as ErrorResponse | null)?.message) {
        message = (error.error as ErrorResponse).message;
      }
    }

    this.authStore.setError(message);
  }
}
