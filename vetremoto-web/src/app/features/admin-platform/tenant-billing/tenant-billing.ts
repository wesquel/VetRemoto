import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TenantService } from '../tenants/tenant.service';
import { BillingService } from '../../admin-municipal/billing/billing.service';
import { PlanService } from '../plans/plan.service';
import { ChangeContractDialog } from './change-contract-dialog/change-contract-dialog';
import { TenantSummaryResponse } from '../../../shared/models/tenant.model';
import { ContractResponse, CreateContractRequest, InvoiceResponse, PlanResponse, UsageSnapshotResponse } from '../../../shared/models/billing.model';
import { ErrorResponse } from '../../../shared/models/api-response.model';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { DsSelect, DsSelectOption } from '../../../shared/ui/select/ds-select';
import { DsButton } from '../../../shared/ui/button/ds-button';
import { DateBrPipe } from '../../../shared/pipes/date-br.pipe';

const DISPLAYED_INVOICE_COLUMNS = ['dueDate', 'amount', 'status', 'actions'];

/**
 * Gestão de contratos/faturas por município — exclusivo `platform_admin`.
 * Não existe endpoint pra listar municípios no contrato original do roadmap;
 * `TenantController` foi adicionado (ver debitos-tecnicos.md) só pra
 * alimentar este seletor, sem virar o CRUD de tenant que o roadmap adia.
 */
@Component({
  imports: [
    DecimalPipe,
    FormsModule,
    MatTableModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
    StatusBadge,
    DsSelect,
    DsButton,
    DateBrPipe,
  ],
  selector: 'app-tenant-billing',
  styleUrl: './tenant-billing.scss',
  templateUrl: './tenant-billing.html',
})
export class TenantBilling {
  private readonly tenantService = inject(TenantService);
  private readonly billingService = inject(BillingService);
  private readonly planService = inject(PlanService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly displayedInvoiceColumns = DISPLAYED_INVOICE_COLUMNS;

  protected readonly tenants = signal<TenantSummaryResponse[]>([]);
  protected readonly loadingTenants = signal(true);
  protected readonly selectedTenantId = signal<string | null>(null);

  protected readonly plansById = signal<Record<string, string>>({});
  protected readonly contracts = signal<ContractResponse[]>([]);
  protected readonly invoices = signal<InvoiceResponse[]>([]);
  protected readonly usage = signal<UsageSnapshotResponse | null>(null);
  protected readonly usageUnavailable = signal(false);
  protected readonly loadingDetail = signal(false);
  protected readonly generatingReport = signal(false);
  protected readonly updatingInvoiceId = signal<string | null>(null);

  protected readonly currentContract = computed(
    () => this.contracts().find((contract) => contract.is_current) ?? null,
  );

  protected readonly tenantOptions = computed<DsSelectOption[]>(() =>
    this.tenants().map((tenant) => ({ value: tenant.id, label: tenant.name })),
  );

  constructor() {
    this.tenantService.list().subscribe({
      next: (tenants) => {
        this.tenants.set(tenants);
        this.loadingTenants.set(false);
      },
      error: () => this.loadingTenants.set(false),
    });

    this.planService.list().subscribe({
      next: (plans: PlanResponse[]) => {
        this.plansById.set(Object.fromEntries(plans.map((plan) => [plan.id, plan.name])));
      },
    });
  }

  protected planName(planId: string): string {
    return this.plansById()[planId] ?? planId;
  }

  protected selectTenant(tenantId: string): void {
    this.selectedTenantId.set(tenantId);
    this.loadDetail(tenantId);
  }

  protected openCreateContract(): void {
    const tenantId = this.selectedTenantId();
    if (!tenantId) {
      return;
    }
    this.dialog
      .open(ChangeContractDialog, { data: { mode: 'create' } })
      .afterClosed()
      .subscribe((request: CreateContractRequest | undefined) => {
        if (!request) {
          return;
        }
        this.billingService.createContract(tenantId, request).subscribe({
          next: () => {
            this.snackBar.open('Contrato criado.', 'Fechar', { duration: 4000 });
            this.loadDetail(tenantId);
          },
          error: (error: unknown) => this.showError(error),
        });
      });
  }

  protected openChangeContract(): void {
    const tenantId = this.selectedTenantId();
    if (!tenantId) {
      return;
    }
    this.dialog
      .open(ChangeContractDialog, { data: { mode: 'change' } })
      .afterClosed()
      .subscribe((request: CreateContractRequest | undefined) => {
        if (!request) {
          return;
        }
        this.billingService.changeCurrentContract(tenantId, request).subscribe({
          next: () => {
            this.snackBar.open('Plano alterado.', 'Fechar', { duration: 4000 });
            this.loadDetail(tenantId);
          },
          error: (error: unknown) => this.showError(error),
        });
      });
  }

  protected markInvoicePaid(invoice: InvoiceResponse): void {
    const tenantId = this.selectedTenantId();
    if (!tenantId) {
      return;
    }
    this.updatingInvoiceId.set(invoice.id);
    this.billingService.updateInvoiceStatus(tenantId, invoice.id, 'paid').subscribe({
      next: (updated) => {
        this.invoices.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
        this.updatingInvoiceId.set(null);
      },
      error: (error: unknown) => {
        this.updatingInvoiceId.set(null);
        this.showError(error);
      },
    });
  }

  protected generateConsumptionReport(): void {
    const tenantId = this.selectedTenantId();
    if (!tenantId) {
      return;
    }
    this.generatingReport.set(true);
    // `period` é `LocalDate` no backend (dia completo, não "YYYY-MM") — usa o
    // primeiro dia do mês corrente como convenção.
    const period = `${new Date().toISOString().slice(0, 7)}-01`;
    this.billingService.createConsumptionReport(tenantId, { period }).subscribe({
      next: () => {
        this.generatingReport.set(false);
        this.snackBar.open('Relatório de consumo gerado e enviado por e-mail.', 'Fechar', { duration: 4000 });
      },
      error: (error: unknown) => {
        this.generatingReport.set(false);
        this.showError(error);
      },
    });
  }

  private loadDetail(tenantId: string): void {
    this.loadingDetail.set(true);
    this.usage.set(null);
    this.usageUnavailable.set(false);

    this.billingService.contracts(tenantId).subscribe({
      next: (contracts) => {
        this.contracts.set(contracts);
        this.loadingDetail.set(false);
      },
      error: () => this.loadingDetail.set(false),
    });

    this.billingService.invoices(tenantId, 0, 20).subscribe({
      next: (page) => this.invoices.set(page.data),
    });

    this.billingService.currentUsage(tenantId).subscribe({
      next: (usage) => this.usage.set(usage),
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 422) {
          this.usageUnavailable.set(true);
        }
      },
    });
  }

  private showError(error: unknown): void {
    const message =
      error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message
        ? (error.error as ErrorResponse).message
        : 'Não foi possível completar a ação.';
    this.snackBar.open(message, 'Fechar', { duration: 5000 });
  }
}
