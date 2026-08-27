import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { PlanService } from '../../plans/plan.service';
import { CreateContractRequest, PlanResponse } from '../../../../shared/models/billing.model';

export interface ChangeContractDialogData {
  mode: 'create' | 'change';
}

/** Usado tanto pra criar o primeiro contrato de um município quanto pra trocar de plano (mesmo DTO no backend). */
@Component({
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule],
  selector: 'app-change-contract-dialog',
  styleUrl: './change-contract-dialog.scss',
  templateUrl: './change-contract-dialog.html',
})
export class ChangeContractDialog {
  private readonly fb = inject(FormBuilder);
  private readonly planService = inject(PlanService);
  private readonly dialogRef = inject(MatDialogRef<ChangeContractDialog, CreateContractRequest>);
  protected readonly data = inject<ChangeContractDialogData>(MAT_DIALOG_DATA);

  protected readonly plans = signal<PlanResponse[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    planId: ['', Validators.required],
    contractedLives: [1, [Validators.required, Validators.min(1)]],
    startDate: ['', Validators.required],
  });

  constructor() {
    this.planService.list().subscribe({
      next: (plans) => this.plans.set(plans.filter((plan) => plan.visibility === 'available')),
    });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected confirm(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    this.dialogRef.close({
      plan_id: raw.planId,
      contracted_lives: raw.contractedLives,
      start_date: raw.startDate,
    });
  }
}
