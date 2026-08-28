import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription, timer } from 'rxjs';
import { AuditLogService, AuditLogFilters } from '../audit-log.service';
import { AuditLogDetailDialog } from '../audit-log-detail-dialog/audit-log-detail-dialog';
import { AuditAction, AuditExportResponse, AuditLogSummary } from '../../../../shared/models/audit.model';
import { TenantService } from '../../tenants/tenant.service';
import { TenantSummaryResponse } from '../../../../shared/models/tenant.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { DsSelect, DsSelectOption } from '../../../../shared/ui/select/ds-select';
import { DsInput } from '../../../../shared/ui/input/ds-input';
import { DsButton } from '../../../../shared/ui/button/ds-button';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';

const DISPLAYED_COLUMNS = ['actor', 'action', 'resource', 'createdAt'];
const EXPORT_POLL_INTERVAL_MS = 2000;
const EXPORT_POLL_MAX_ATTEMPTS = 30;

const ACTION_LABELS: Record<AuditAction, string> = {
  read_sensitive: 'Leitura sensível',
  write: 'Escrita',
  soft_delete: 'Exclusão lógica',
  hard_delete: 'Exclusão física',
  export: 'Exportação',
  break_glass: 'Acesso de emergência',
};

const ACTION_OPTIONS: DsSelectOption[] = [
  { value: '', label: 'Todas' },
  ...(Object.entries(ACTION_LABELS) as [AuditAction, string][]).map(([value, label]) => ({ value, label })),
];

/**
 * Paginação por **cursor** (não `page`/`size`) — cada resposta traz
 * `next_cursor`; "Carregar mais" acrescenta à lista em vez de trocar de
 * página, porque cursor não permite "voltar" nem pular direto pra página N.
 */
@Component({
  imports: [
    ReactiveFormsModule,
    MatTableModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
    DsSelect,
    DsInput,
    DsButton,
    DateBrPipe,
  ],
  selector: 'app-audit-log-list',
  styleUrl: './audit-log-list.scss',
  templateUrl: './audit-log-list.html',
})
export class AuditLogList implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly auditLogService = inject(AuditLogService);
  private readonly tenantService = inject(TenantService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  private exportPollSubscription: Subscription | null = null;

  protected readonly displayedColumns = DISPLAYED_COLUMNS;
  protected readonly actionOptions = ACTION_OPTIONS;

  protected readonly logs = signal<AuditLogSummary[]>([]);
  protected readonly nextCursor = signal<string | undefined>(undefined);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly exporting = signal(false);

  protected readonly tenants = signal<TenantSummaryResponse[]>([]);
  protected readonly tenantOptions = computed<DsSelectOption[]>(() => [
    { value: '', label: 'Todos os municípios' },
    ...this.tenants().map((tenant) => ({ value: tenant.id, label: tenant.name })),
  ]);

  protected readonly filterForm = this.fb.nonNullable.group({
    tenantId: [''],
    actorId: [''],
    action: [''],
    resourceType: [''],
    dateFrom: [''],
    dateTo: [''],
  });

  constructor() {
    this.tenantService.list().subscribe({ next: (tenants) => this.tenants.set(tenants) });
    this.load();
  }

  ngOnDestroy(): void {
    this.exportPollSubscription?.unsubscribe();
  }

  protected actionLabel(action: string): string {
    return ACTION_LABELS[action as AuditAction] ?? action;
  }

  protected applyFilters(): void {
    this.load();
  }

  protected loadMore(): void {
    const cursor = this.nextCursor();
    if (!cursor) {
      return;
    }
    this.loadingMore.set(true);
    this.auditLogService.list(this.currentFilters(), cursor).subscribe({
      next: (page) => {
        this.logs.update((list) => [...list, ...page.data]);
        this.nextCursor.set(page.next_cursor);
        this.loadingMore.set(false);
      },
      error: () => this.loadingMore.set(false),
    });
  }

  protected openDetail(log: AuditLogSummary): void {
    this.auditLogService.getById(log.id).subscribe({
      next: (detail) => {
        this.dialog.open(AuditLogDetailDialog, { data: { detail } });
      },
      error: () => this.snackBar.open('Não foi possível carregar o detalhe.', 'Fechar', { duration: 5000 }),
    });
  }

  protected exportCsv(): void {
    this.exporting.set(true);
    const filters = this.currentFilters();
    this.auditLogService
      .export({
        tenant_id: filters.tenantId,
        actor_id: filters.actorId,
        action: filters.action,
        resource_type: filters.resourceType,
        date_from: filters.dateFrom,
        date_to: filters.dateTo,
      })
      .subscribe({
        next: (result) => this.pollExportStatus(result.id, 0),
        error: () => {
          this.exporting.set(false);
          this.snackBar.open('Não foi possível exportar.', 'Fechar', { duration: 5000 });
        },
      });
  }

  private pollExportStatus(exportId: string, attempt: number): void {
    this.exportPollSubscription?.unsubscribe();

    if (attempt >= EXPORT_POLL_MAX_ATTEMPTS) {
      this.exporting.set(false);
      this.snackBar.open('A exportação está demorando mais que o esperado. Tente novamente em instantes.', 'Fechar', {
        duration: 6000,
      });
      return;
    }

    this.exportPollSubscription = timer(EXPORT_POLL_INTERVAL_MS).subscribe(() => {
      this.auditLogService.getExportStatus(exportId).subscribe({
        next: (result) => this.handleExportStatus(result, attempt),
        error: () => {
          this.exporting.set(false);
          this.snackBar.open('Não foi possível exportar.', 'Fechar', { duration: 5000 });
        },
      });
    });
  }

  private handleExportStatus(result: AuditExportResponse, attempt: number): void {
    if (result.status === 'pending' || result.status === 'processing') {
      this.pollExportStatus(result.id, attempt + 1);
      return;
    }

    this.exporting.set(false);

    if (result.status === 'failed') {
      this.snackBar.open(result.error_message ?? 'Não foi possível exportar.', 'Fechar', { duration: 5000 });
      return;
    }

    if (result.file_url?.startsWith('local-dev://')) {
      this.snackBar.open(
        'Exportação gerada, mas o download só funciona em produção — este ambiente ainda usa armazenamento local de teste.',
        'Fechar',
        { duration: 6000 },
      );
      return;
    }

    if (result.file_url) {
      window.open(result.file_url, '_blank');
    }
  }

  private currentFilters(): AuditLogFilters {
    const raw = this.filterForm.getRawValue();
    return {
      tenantId: raw.tenantId || undefined,
      actorId: raw.actorId || undefined,
      action: (raw.action || undefined) as AuditAction | undefined,
      resourceType: raw.resourceType || undefined,
      dateFrom: raw.dateFrom ? new Date(raw.dateFrom).toISOString() : undefined,
      dateTo: raw.dateTo ? new Date(raw.dateTo).toISOString() : undefined,
    };
  }

  private load(): void {
    this.loading.set(true);
    this.auditLogService.list(this.currentFilters()).subscribe({
      next: (page) => {
        this.logs.set(page.data);
        this.nextCursor.set(page.next_cursor);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
