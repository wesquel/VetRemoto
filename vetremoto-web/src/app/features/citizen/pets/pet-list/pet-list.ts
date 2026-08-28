import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { PetService } from '../pet.service';
import { PetResponse } from '../../../../shared/models/pet.model';
import { ErrorResponse } from '../../../../shared/models/api-response.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { PetAvatar } from '../../../../shared/components/pet-avatar/pet-avatar';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { DsButton } from '../../../../shared/ui/button/ds-button';
import { DsIconButton } from '../../../../shared/ui/icon-button/ds-icon-button';
import { PetSpeciesPipe } from '../../../../shared/pipes/pet-species.pipe';

const DISPLAYED_COLUMNS = ['pet', 'species', 'status', 'actions'];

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
    PetAvatar,
    DsButton,
    DsIconButton,
    PetSpeciesPipe,
  ],
  selector: 'app-pet-list',
  styleUrl: './pet-list.scss',
  templateUrl: './pet-list.html',
})
export class PetList {
  private readonly petService = inject(PetService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly displayedColumns = DISPLAYED_COLUMNS;
  protected readonly pets = signal<PetResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(20);
  protected readonly totalElements = signal(0);
  protected readonly sort = signal<string | undefined>(undefined);

  constructor() {
    this.loadPets();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadPets();
  }

  protected onSortChange(sortState: Sort): void {
    this.sort.set(sortState.direction ? `${sortState.active},${sortState.direction}` : undefined);
    this.pageIndex.set(0);
    this.loadPets();
  }

  protected deactivate(pet: PetResponse): void {
    this.dialog
      .open(ConfirmDialog, {
        data: {
          title: 'Desativar pet',
          message: `Tem certeza que deseja desativar ${pet.name}? Pets com atendimento em andamento não podem ser desativados.`,
          confirmLabel: 'Desativar',
          destructive: true,
        },
      })
      .afterClosed()
      .subscribe((confirmed: boolean | undefined) => {
        if (!confirmed) {
          return;
        }
        this.petService.deactivate(pet.id).subscribe({
          next: () => {
            this.snackBar.open(`${pet.name} foi desativado.`, 'Fechar', { duration: 4000 });
            this.loadPets();
          },
          error: (error: unknown) => this.showError(error),
        });
      });
  }

  private loadPets(): void {
    this.loading.set(true);
    this.petService.list(this.pageIndex(), this.pageSize(), this.sort()).subscribe({
      next: (page) => {
        this.pets.set(page.data);
        this.totalElements.set(page.meta.total_elements);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.showError(error);
      },
    });
  }

  private showError(error: unknown): void {
    const message =
      error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message
        ? (error.error as ErrorResponse).message
        : 'Não foi possível completar a ação. Tente novamente.';
    this.snackBar.open(message, 'Fechar', { duration: 5000 });
  }
}
