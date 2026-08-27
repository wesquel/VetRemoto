import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { DsrStatus, UpdateDataSubjectRequestRequest } from '../../../../shared/models/lgpd.model';

export interface ResolveDsrDialogData {
  requestTypeLabel: string;
}

/** Diálogo pra `municipal_admin`/`platform_admin` resolverem uma solicitação LGPD pendente. */
@Component({
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatSelectModule, MatInputModule, MatButtonModule],
  selector: 'app-resolve-dsr-dialog',
  styleUrl: './resolve-dsr-dialog.scss',
  templateUrl: './resolve-dsr-dialog.html',
})
export class ResolveDsrDialog {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<ResolveDsrDialog, UpdateDataSubjectRequestRequest>);
  protected readonly data = inject<ResolveDsrDialogData>(MAT_DIALOG_DATA);

  protected readonly form = this.fb.nonNullable.group({
    status: ['completed' as DsrStatus, Validators.required],
    resolutionNotes: [''],
  });

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected confirm(): void {
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue();
    this.dialogRef.close({
      status: raw.status,
      resolution_notes: raw.resolutionNotes || undefined,
    });
  }
}
