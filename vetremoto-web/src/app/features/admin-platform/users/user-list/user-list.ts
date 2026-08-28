import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { UserAdminService } from '../../../admin-municipal/users/user-admin.service';
import { UserAdminResponse } from '../../../../shared/models/user-admin.model';
import { roleLabel } from '../../../../core/auth/role-labels';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { DsButton } from '../../../../shared/ui/button/ds-button';

const DISPLAYED_COLUMNS = ['fullName', 'email', 'roles', 'status'];

/** `GET /users` sem `tenantId` mostra so staff de escopo global (support/auditor/platform_admin). */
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
  selector: 'app-platform-user-list',
  styleUrl: './user-list.scss',
  templateUrl: './user-list.html',
})
export class UserList {
  private readonly userAdminService = inject(UserAdminService);
  private readonly router = inject(Router);

  protected readonly displayedColumns = DISPLAYED_COLUMNS;
  protected readonly users = signal<UserAdminResponse[]>([]);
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

  protected rolesLabel(user: UserAdminResponse): string {
    return user.roles.length > 0 ? user.roles.map(roleLabel).join(', ') : '—';
  }

  protected openEdit(user: UserAdminResponse): void {
    this.router.navigate(['/plataforma/usuarios', user.id, 'editar']);
  }

  private load(): void {
    this.loading.set(true);
    this.userAdminService.list(this.pageIndex(), this.pageSize(), undefined, this.sort()).subscribe({
      next: (page) => {
        this.users.set(page.data);
        this.totalElements.set(page.meta.total_elements);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
