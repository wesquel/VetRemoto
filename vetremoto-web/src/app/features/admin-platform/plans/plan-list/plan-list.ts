import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { PlanService } from '../plan.service';
import { PlanFormDialog } from '../plan-form-dialog/plan-form-dialog';
import { PlanResponse } from '../../../../shared/models/billing.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { DsButton } from '../../../../shared/ui/button/ds-button';
import { DsIconButton } from '../../../../shared/ui/icon-button/ds-icon-button';

const DISPLAYED_COLUMNS = ['name', 'lives', 'price', 'visibility', 'actions'];

@Component({
  imports: [
    DecimalPipe,
    MatTableModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
    StatusBadge,
    DsButton,
    DsIconButton,
  ],
  selector: 'app-plan-list',
  styleUrl: './plan-list.scss',
  templateUrl: './plan-list.html',
})
export class PlanList {
  private readonly planService = inject(PlanService);
  private readonly dialog = inject(MatDialog);

  protected readonly displayedColumns = DISPLAYED_COLUMNS;
  protected readonly plans = signal<PlanResponse[]>([]);
  protected readonly loading = signal(true);

  constructor() {
    this.load();
  }

  protected openCreate(): void {
    this.dialog
      .open(PlanFormDialog, { data: {} })
      .afterClosed()
      .subscribe((saved: boolean | undefined) => {
        if (saved) {
          this.load();
        }
      });
  }

  protected openEdit(plan: PlanResponse): void {
    this.dialog
      .open(PlanFormDialog, { data: { plan } })
      .afterClosed()
      .subscribe((saved: boolean | undefined) => {
        if (saved) {
          this.load();
        }
      });
  }

  private load(): void {
    this.loading.set(true);
    this.planService.list().subscribe({
      next: (plans) => {
        this.plans.set(plans);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
