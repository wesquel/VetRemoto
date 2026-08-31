import { Component, inject, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { TenantService } from '../tenant.service';
import { TenantFormDialog } from '../tenant-form-dialog/tenant-form-dialog';
import { TenantSummaryResponse } from '../../../../shared/models/tenant.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { DsButton } from '../../../../shared/ui/button/ds-button';
import { DsIconButton } from '../../../../shared/ui/icon-button/ds-icon-button';

const DISPLAYED_COLUMNS = ['name', 'slug', 'status', 'actions'];

/** Cadastro de municípios — `platform_admin`. `GET /tenants` já devolve tudo (sem paginação real no backend). */
@Component({
  imports: [
    MatTableModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
    StatusBadge,
    DsButton,
    DsIconButton,
  ],
  selector: 'app-tenant-list',
  styleUrl: './tenant-list.scss',
  templateUrl: './tenant-list.html',
})
export class TenantList {
  private readonly tenantService = inject(TenantService);
  private readonly dialog = inject(MatDialog);

  protected readonly displayedColumns = DISPLAYED_COLUMNS;
  protected readonly tenants = signal<TenantSummaryResponse[]>([]);
  protected readonly loading = signal(true);

  constructor() {
    this.load();
  }

  protected openCreate(): void {
    this.dialog
      .open(TenantFormDialog, { data: {} })
      .afterClosed()
      .subscribe((saved: boolean | undefined) => {
        if (saved) {
          this.load();
        }
      });
  }

  protected openEdit(tenant: TenantSummaryResponse): void {
    this.tenantService.getById(tenant.id).subscribe({
      next: (fullTenant) => {
        this.dialog
          .open(TenantFormDialog, { data: { tenant: fullTenant } })
          .afterClosed()
          .subscribe((saved: boolean | undefined) => {
            if (saved) {
              this.load();
            }
          });
      },
    });
  }

  private load(): void {
    this.loading.set(true);
    this.tenantService.list().subscribe({
      next: (tenants) => {
        this.tenants.set(tenants);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
