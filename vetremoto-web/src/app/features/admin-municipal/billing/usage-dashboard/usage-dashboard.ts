import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { BillingService } from '../billing.service';
import { TokenService } from '../../../../core/auth/token.service';
import { ContractResponse, UsageSnapshotResponse } from '../../../../shared/models/billing.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';

/**
 * `GET /tenants/{id}/usage` pode dar `422` "Nenhum snapshot para o periodo
 * informado" se o job diário (`@Scheduled`, 03:00) ainda não rodou no
 * ambiente — trata isso como um estado vazio normal, não como erro.
 */
@Component({
  imports: [DecimalPipe, MatProgressBarModule, PageHeader, EmptyState, StatusBadge, DateBrPipe],
  selector: 'app-usage-dashboard',
  styleUrl: './usage-dashboard.scss',
  templateUrl: './usage-dashboard.html',
})
export class UsageDashboard {
  private readonly billingService = inject(BillingService);
  private readonly tokenService = inject(TokenService);

  private readonly tenantId = this.tokenService.getTenantId() ?? '';

  protected readonly usage = signal<UsageSnapshotResponse | null>(null);
  protected readonly usageUnavailable = signal(false);
  protected readonly history = signal<UsageSnapshotResponse[]>([]);
  protected readonly currentContract = signal<ContractResponse | null>(null);
  protected readonly loading = signal(true);

  constructor() {
    this.billingService.currentUsage(this.tenantId).subscribe({
      next: (usage) => {
        this.usage.set(usage);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 422) {
          this.usageUnavailable.set(true);
        }
        this.loading.set(false);
      },
    });

    this.billingService.usageHistory(this.tenantId).subscribe({
      next: (history) => this.history.set(history),
    });

    this.billingService.contracts(this.tenantId).subscribe({
      next: (contracts) => this.currentContract.set(contracts.find((c) => c.is_current) ?? null),
    });
  }
}
