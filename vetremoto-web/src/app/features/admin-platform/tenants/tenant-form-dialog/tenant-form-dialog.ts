import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { TenantService } from '../tenant.service';
import { TenantResponse, TenantStatus } from '../../../../shared/models/tenant.model';
import { ErrorResponse } from '../../../../shared/models/api-response.model';

export interface TenantFormDialogData {
  /** Ausente = cadastrar um município novo; presente = editar. */
  tenant?: TenantResponse;
}

/**
 * `slug` só existe em `CreateTenantRequest` — usado na resolução de login
 * (subdomínio/URL), imutável depois de criado, por isso fica somente leitura
 * no modo de edição. `status` só pode ser mudado depois de criado (a criação
 * sempre começa como `onboarding` no backend).
 */
@Component({
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule],
  selector: 'app-tenant-form-dialog',
  styleUrl: './tenant-form-dialog.scss',
  templateUrl: './tenant-form-dialog.html',
})
export class TenantFormDialog {
  private readonly fb = inject(FormBuilder);
  private readonly tenantService = inject(TenantService);
  private readonly dialogRef = inject(MatDialogRef<TenantFormDialog, boolean>);
  protected readonly data = inject<TenantFormDialogData>(MAT_DIALOG_DATA);

  protected readonly isEdit = !!this.data.tenant;
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: [this.data.tenant?.name ?? '', [Validators.required, Validators.maxLength(120)]],
    slug: [
      this.data.tenant?.slug ?? '',
      [Validators.required, Validators.maxLength(60), Validators.pattern(/^[a-z0-9-]+$/)],
    ],
    cnpj: [this.data.tenant?.cnpj ?? '', [Validators.maxLength(20)]],
    status: [this.data.tenant?.status ?? ('onboarding' as TenantStatus)],
    managerName: [this.data.tenant?.manager_name ?? '', [Validators.maxLength(120)]],
    managerEmail: [this.data.tenant?.manager_email ?? '', [Validators.email, Validators.maxLength(160)]],
  });

  constructor() {
    if (this.isEdit) {
      this.form.controls.slug.disable();
    }
  }

  protected cancel(): void {
    this.dialogRef.close(false);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const raw = this.form.getRawValue();

    const request$ = this.isEdit
      ? this.tenantService.update(this.data.tenant!.id, {
          name: raw.name,
          cnpj: raw.cnpj || undefined,
          status: raw.status,
          manager_name: raw.managerName || undefined,
          manager_email: raw.managerEmail || undefined,
        })
      : this.tenantService.create({
          name: raw.name,
          slug: raw.slug,
          cnpj: raw.cnpj || undefined,
          manager_name: raw.managerName || undefined,
          manager_email: raw.managerEmail || undefined,
        });

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogRef.close(true);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(
          error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message
            ? (error.error as ErrorResponse).message
            : 'Não foi possível salvar o município.',
        );
      },
    });
  }
}
