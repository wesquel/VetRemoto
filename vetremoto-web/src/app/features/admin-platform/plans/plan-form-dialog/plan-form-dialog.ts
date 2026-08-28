import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { PlanService } from '../plan.service';
import { PlanResponse, PlanVisibility } from '../../../../shared/models/billing.model';
import { ErrorResponse } from '../../../../shared/models/api-response.model';

export interface PlanFormDialogData {
  /** Ausente = criar um plano novo; presente = editar. */
  plan?: PlanResponse;
}

/**
 * `name`/`min_lives` só existem em `CreatePlanRequest` — `UpdatePlanRequest`
 * não os aceita (o backend não permite mudar depois de criado), por isso
 * ficam somente leitura no modo de edição.
 */
@Component({
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule],
  selector: 'app-plan-form-dialog',
  styleUrl: './plan-form-dialog.scss',
  templateUrl: './plan-form-dialog.html',
})
export class PlanFormDialog {
  private readonly fb = inject(FormBuilder);
  private readonly planService = inject(PlanService);
  private readonly dialogRef = inject(MatDialogRef<PlanFormDialog, boolean>);
  protected readonly data = inject<PlanFormDialogData>(MAT_DIALOG_DATA);

  protected readonly isEdit = !!this.data.plan;
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: [this.data.plan?.name ?? '', [Validators.required, Validators.maxLength(60)]],
    minLives: [this.data.plan?.min_lives ?? 0, [Validators.required, Validators.min(0)]],
    maxLives: [this.data.plan?.max_lives ?? (null as number | null)],
    maxLivesPerTutor: [this.data.plan?.max_lives_per_tutor ?? (null as number | null), [Validators.min(1)]],
    basePrice: [this.data.plan?.base_price ?? 0, [Validators.required, Validators.min(0)]],
    visibility: [this.data.plan?.visibility ?? ('available' as PlanVisibility)],
    internalNotes: [this.data.plan?.internal_notes ?? '', [Validators.maxLength(500)]],
  });

  constructor() {
    if (this.isEdit) {
      this.form.controls.name.disable();
      this.form.controls.minLives.disable();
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
      ? this.planService.update(this.data.plan!.id, {
          max_lives: raw.maxLives ?? undefined,
          max_lives_per_tutor: raw.maxLivesPerTutor ?? undefined,
          base_price: raw.basePrice,
          visibility: raw.visibility,
          internal_notes: raw.internalNotes || undefined,
        })
      : this.planService.create({
          name: raw.name,
          min_lives: raw.minLives,
          max_lives: raw.maxLives ?? undefined,
          max_lives_per_tutor: raw.maxLivesPerTutor ?? undefined,
          base_price: raw.basePrice,
          internal_notes: raw.internalNotes || undefined,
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
            : 'Não foi possível salvar o plano.',
        );
      },
    });
  }
}
