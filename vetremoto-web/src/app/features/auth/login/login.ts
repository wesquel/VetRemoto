import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthStore } from '../../../core/store/auth.store';
import { resolveRoleHomeRoute } from '../../../core/auth/role-routes';
import { ErrorResponse } from '../../../shared/models/api-response.model';
import { LoginResponse, UserRole } from '../../../shared/models/auth.model';
import { BrandMark } from '../../../shared/components/brand-mark/brand-mark';

/**
 * `POST /auth/login`. `tenant_slug` é opcional (staff de escopo global como
 * `platform_admin`/`support` não pertence a nenhum tenant). O caso `202`/
 * `mfa_required` dispara pra qualquer usuário com MFA ativado no Perfil,
 * redirecionando pra tela de desafio (`/auth/mfa`).
 */
@Component({
  imports: [ReactiveFormsModule, RouterLink, BrandMark],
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
      } else if (error.status === 423) {
        // Conta bloqueada temporariamente após tentativas inválidas — distinto do 401 genérico.
        message = (error.error as ErrorResponse | null)?.message
          ?? 'Muitas tentativas de login inválidas. Tente novamente em alguns minutos.';
      } else if ((error.error as ErrorResponse | null)?.message) {
        message = (error.error as ErrorResponse).message;
      }
    }

    this.authStore.setError(message);
  }
}
