import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { VeterinarianService } from '../veterinarian.service';
import { VeterinarianAdminResponse } from '../../../../shared/models/veterinarian.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { DsButton } from '../../../../shared/ui/button/ds-button';

const DISPLAYED_COLUMNS = ['fullName', 'email', 'crmv', 'status'];

/** `GET /veterinarians` já vem escopado pelo backend ao tenant do admin autenticado (RLS). */
@Component({
  imports: [
    RouterLink,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
    StatusBadge,
    DsButton,
  ],
  selector: 'app-veterinarian-list',
  styleUrl: './veterinarian-list.scss',
  templateUrl: './veterinarian-list.html',
})
export class VeterinarianList {
  private readonly veterinarianService = inject(VeterinarianService);
  private readonly router = inject(Router);

  protected readonly displayedColumns = DISPLAYED_COLUMNS;
  protected readonly veterinarians = signal<VeterinarianAdminResponse[]>([]);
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

  protected openEdit(vet: VeterinarianAdminResponse): void {
    this.router.navigate(['/admin/veterinarios', vet.id, 'editar']);
  }

  private load(): void {
    this.loading.set(true);
    this.veterinarianService.list(this.pageIndex(), this.pageSize(), this.sort()).subscribe({
      next: (page) => {
        this.veterinarians.set(page.data);
        this.totalElements.set(page.meta.total_elements);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
