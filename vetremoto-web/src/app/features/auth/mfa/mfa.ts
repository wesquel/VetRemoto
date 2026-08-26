import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthStore } from '../../../core/store/auth.store';
import { resolveRoleHomeRoute } from '../../../core/auth/role-routes';
import { ErrorResponse } from '../../../shared/models/api-response.model';
import { UserRole } from '../../../shared/models/auth.model';

/**
 * `POST /auth/mfa/verify`. Nunca dispara no MVP (nenhum usuário semeado tem
 * `mfa_enabled=true` — hoje o backend sempre retorna `422` aqui), mas o
 * formulário existe por completude de contrato, como pedido no roadmap.
 * O `mfa_challenge_id` chega via `history.state` da navegação feita pelo
 * `Login`; se a página for recarregada esse estado se perde de propósito
 * (não há nada para retomar sem ele).
 */
@Component({
  imports: [ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  selector: 'app-mfa',
  styleUrl: './mfa.scss',
  templateUrl: './mfa.html',
})
export class Mfa {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly authStore = inject(AuthStore);

  protected readonly challengeId = (history.state as { mfaChallengeId?: string } | null)
    ?.mfaChallengeId ?? null;

  protected readonly form = this.fb.nonNullable.group({
    otpCode: ['', [Validators.required]],
  });

  protected submit(): void {
    if (!this.challengeId || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.authStore.setError(null);

    this.authService
      .verifyMfa({ mfa_challenge_id: this.challengeId, otp_code: this.form.getRawValue().otpCode })
      .subscribe({
        next: () =>
          this.authService.loadProfile().subscribe({
            next: (profile) => this.router.navigateByUrl(resolveRoleHomeRoute(profile.roles as UserRole[])),
            error: (error: unknown) => this.handleError(error),
          }),
        error: (error: unknown) => this.handleError(error),
      });
  }

  private handleError(error: unknown): void {
    let message = 'Não foi possível verificar o código. Tente novamente.';

    if (error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message) {
      message = (error.error as ErrorResponse).message;
    }

    this.authStore.setError(message);
  }
}
