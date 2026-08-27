import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { LgpdService } from './lgpd.service';
import { CONSENT_TYPE_LABELS, CURRENT_CONSENT_VERSION } from './consent-catalog';
import { ErrorResponse } from '../../shared/models/api-response.model';

/**
 * Modal obrigatório de consentimento LGPD no primeiro acesso — aberto pelo
 * `AppLayout` com `disableClose: true` (sem X, sem fechar clicando fora ou
 * com ESC) quando `terms_of_use`/`privacy_policy` ainda não foram aceitos na
 * versão vigente. Só fecha depois que os dois `POST /consents` derem certo.
 */
@Component({
  imports: [ReactiveFormsModule, MatDialogModule, MatCheckboxModule, MatButtonModule],
  selector: 'app-consent-gate-dialog',
  styleUrl: './consent-gate-dialog.scss',
  templateUrl: './consent-gate-dialog.html',
})
export class ConsentGateDialog {
  private readonly fb = inject(FormBuilder);
  private readonly lgpdService = inject(LgpdService);
  private readonly dialogRef = inject(MatDialogRef<ConsentGateDialog, boolean>);

  protected readonly labels = CONSENT_TYPE_LABELS;
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    termsOfUse: [false, Validators.requiredTrue],
    privacyPolicy: [false, Validators.requiredTrue],
  });

  protected confirm(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    forkJoin([
      this.lgpdService.createConsent({ consent_type: 'terms_of_use', version: CURRENT_CONSENT_VERSION }),
      this.lgpdService.createConsent({ consent_type: 'privacy_policy', version: CURRENT_CONSENT_VERSION }),
    ]).subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogRef.close(true);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(
          error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message
            ? (error.error as ErrorResponse).message
            : 'Não foi possível registrar seu aceite. Tente novamente.',
        );
      },
    });
  }
}
