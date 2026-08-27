import { Component, inject, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LgpdService } from '../../../core/consent/lgpd.service';
import { ResolveDsrDialog } from './resolve-dsr-dialog/resolve-dsr-dialog';
import { DataSubjectRequestResponse } from '../../../shared/models/lgpd.model';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { DsButton } from '../../../shared/ui/button/ds-button';
import { DateBrPipe } from '../../../shared/pipes/date-br.pipe';

const REQUEST_TYPE_LABELS: Record<string, string> = {
  access: 'Acessar dados',
  correction: 'Corrigir dados',
  portability: 'Portabilidade',
  elimination: 'Eliminar dados',
};

const DISPLAYED_COLUMNS = ['type', 'status', 'createdAt', 'actions'];

/**
 * `GET /data-subject-requests` como `municipal_admin` lista o tenant inteiro
 * (corrigido no backend — antes só devolvia as solicitações do próprio
 * admin). Resolver não apaga dados de verdade — o backend só registra o
 * evento de auditoria `hard_delete` numa eliminação; a exclusão física fica
 * pra quando existir uma procedure privilegiada definida (ver roadmap).
 */
@Component({
  imports: [MatTableModule, MatProgressBarModule, PageHeader, EmptyState, StatusBadge, DsButton, DateBrPipe],
  selector: 'app-lgpd-queue',
  styleUrl: './lgpd-queue.scss',
  templateUrl: './lgpd-queue.html',
})
export class LgpdQueue {
  private readonly lgpdService = inject(LgpdService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly displayedColumns = DISPLAYED_COLUMNS;
  protected readonly requests = signal<DataSubjectRequestResponse[]>([]);
  protected readonly loading = signal(true);

  constructor() {
    this.load();
  }

  protected typeLabel(type: string): string {
    return REQUEST_TYPE_LABELS[type] ?? type;
  }

  protected resolve(request: DataSubjectRequestResponse): void {
    this.dialog
      .open(ResolveDsrDialog, { data: { requestTypeLabel: this.typeLabel(request.request_type) } })
      .afterClosed()
      .subscribe((result) => {
        if (!result) {
          return;
        }
        this.lgpdService.resolveDataSubjectRequest(request.id, result).subscribe({
          next: (updated) => {
            this.requests.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
            this.snackBar.open('Solicitação resolvida.', 'Fechar', { duration: 4000 });
          },
          error: () => {
            this.snackBar.open('Não foi possível resolver a solicitação.', 'Fechar', { duration: 5000 });
          },
        });
      });
  }

  private load(): void {
    this.loading.set(true);
    this.lgpdService.listDataSubjectRequests(0, 50).subscribe({
      next: (page) => {
        this.requests.set(page.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
