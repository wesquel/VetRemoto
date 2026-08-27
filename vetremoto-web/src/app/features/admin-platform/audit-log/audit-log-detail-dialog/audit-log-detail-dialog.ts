import { Component, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { AuditLogDetailResponse } from '../../../../shared/models/audit.model';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';

export interface AuditLogDetailDialogData {
  detail: AuditLogDetailResponse;
}

@Component({
  imports: [MatDialogModule, MatButtonModule, JsonPipe, DateBrPipe],
  selector: 'app-audit-log-detail-dialog',
  styleUrl: './audit-log-detail-dialog.scss',
  templateUrl: './audit-log-detail-dialog.html',
})
export class AuditLogDetailDialog {
  protected readonly data = inject<AuditLogDetailDialogData>(MAT_DIALOG_DATA);
}
