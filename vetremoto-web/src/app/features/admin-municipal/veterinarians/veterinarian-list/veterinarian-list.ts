import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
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
  imports: [RouterLink, MatTableModule, MatProgressBarModule, PageHeader, EmptyState, StatusBadge, DsButton],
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

  constructor() {
    this.load();
  }

  protected openEdit(vet: VeterinarianAdminResponse): void {
    this.router.navigate(['/admin/veterinarios', vet.id, 'editar']);
  }

  private load(): void {
    this.loading.set(true);
    this.veterinarianService.list(0, 50).subscribe({
      next: (page) => {
        this.veterinarians.set(page.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
