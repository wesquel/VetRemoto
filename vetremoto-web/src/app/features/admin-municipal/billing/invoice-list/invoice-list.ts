import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { BillingService } from '../billing.service';
import { TokenService } from '../../../../core/auth/token.service';
import { InvoiceResponse } from '../../../../shared/models/billing.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';

const DISPLAYED_COLUMNS = ['dueDate', 'amount', 'status', 'paidAt'];

/** `municipal_admin` só lê — marcar como paga é exclusivo de `platform_admin` (Fase 4D). */
@Component({
  imports: [
    DecimalPipe,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
    StatusBadge,
    DateBrPipe,
  ],
  selector: 'app-invoice-list',
  styleUrl: './invoice-list.scss',
  templateUrl: './invoice-list.html',
})
export class InvoiceList {
  private readonly billingService = inject(BillingService);
  private readonly tokenService = inject(TokenService);

  private readonly tenantId = this.tokenService.getTenantId() ?? '';

  protected readonly displayedColumns = DISPLAYED_COLUMNS;
  protected readonly invoices = signal<InvoiceResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(20);
  protected readonly totalElements = signal(0);
  protected readonly sort = signal<string | undefined>(undefined);

  constructor() {
    this.load();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  protected onSortChange(sortState: Sort): void {
    this.sort.set(sortState.direction ? `${sortState.active},${sortState.direction}` : undefined);
    this.pageIndex.set(0);
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.billingService.invoices(this.tenantId, this.pageIndex(), this.pageSize(), this.sort()).subscribe({
      next: (page) => {
        this.invoices.set(page.data);
        this.totalElements.set(page.meta.total_elements);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
