import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuditLogService, AuditLogFilters } from '../audit-log.service';
import { AuditLogDetailDialog } from '../audit-log-detail-dialog/audit-log-detail-dialog';
import { AuditAction, AuditLogSummary } from '../../../../shared/models/audit.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { DsSelect, DsSelectOption } from '../../../../shared/ui/select/ds-select';
import { DsInput } from '../../../../shared/ui/input/ds-input';
import { DsButton } from '../../../../shared/ui/button/ds-button';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';

const DISPLAYED_COLUMNS = ['actor', 'action', 'resource', 'createdAt'];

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
export class AuditLogList {
  private readonly fb = inject(FormBuilder);
  private readonly auditLogService = inject(AuditLogService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly displayedColumns = DISPLAYED_COLUMNS;
  protected readonly actionOptions = ACTION_OPTIONS;

  protected readonly logs = signal<AuditLogSummary[]>([]);
  protected readonly nextCursor = signal<string | undefined>(undefined);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly exporting = signal(false);

  protected readonly filterForm = this.fb.nonNullable.group({
    action: [''],
    resourceType: [''],
    dateFrom: [''],
    dateTo: [''],
  });

  constructor() {
    this.load();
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
        next: (result) => {
          this.exporting.set(false);
          if (result.file_url.startsWith('local-dev://')) {
            this.snackBar.open(
              'Exportação gerada, mas o download só funciona em produção — este ambiente ainda usa armazenamento local de teste.',
              'Fechar',
              { duration: 6000 },
            );
            return;
          }
          window.open(result.file_url, '_blank');
        },
        error: () => {
          this.exporting.set(false);
          this.snackBar.open('Não foi possível exportar.', 'Fechar', { duration: 5000 });
        },
      });
  }

  private currentFilters(): AuditLogFilters {
    const raw = this.filterForm.getRawValue();
    return {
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
