import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AppointmentService } from '../appointment.service';
import { PetService } from '../../pets/pet.service';
import { AppointmentResponse } from '../../../../shared/models/appointment.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { DsButton } from '../../../../shared/ui/button/ds-button';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';

const DISPLAYED_COLUMNS = ['pet', 'reason', 'triage', 'status', 'createdAt'];

/**
 * Histórico de atendimentos do cidadão. `AppointmentResponse` só traz
 * `pet_id`, não o nome — carrega os pets do tutor uma vez (poucos, na
 * prática) para montar um mapa id→nome só para exibição.
 */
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
    DateBrPipe,
  ],
  selector: 'app-appointment-list',
  styleUrl: './appointment-list.scss',
  templateUrl: './appointment-list.html',
})
export class AppointmentList {
  private readonly appointmentService = inject(AppointmentService);
  private readonly petService = inject(PetService);
  private readonly router = inject(Router);

  protected readonly displayedColumns = DISPLAYED_COLUMNS;
  protected readonly appointments = signal<AppointmentResponse[]>([]);
  protected readonly petNamesById = signal<Record<string, string>>({});
  protected readonly loading = signal(true);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(20);
  protected readonly totalElements = signal(0);
  protected readonly sort = signal<string | undefined>(undefined);

  constructor() {
    this.petService.list(0, 100).subscribe({
      next: (page) => {
        this.petNamesById.set(Object.fromEntries(page.data.map((pet) => [pet.id, pet.name])));
      },
    });
    this.loadAppointments();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadAppointments();
  }

  protected onSortChange(sortState: Sort): void {
    this.sort.set(sortState.direction ? `${sortState.active},${sortState.direction}` : undefined);
    this.pageIndex.set(0);
    this.loadAppointments();
  }

  protected openDetail(appointment: AppointmentResponse): void {
    this.router.navigate(['/cidadao/atendimentos', appointment.id]);
  }

  protected petName(petId: string): string {
    return this.petNamesById()[petId] ?? 'Pet';
  }

  private loadAppointments(): void {
    this.loading.set(true);
    this.appointmentService.list(this.pageIndex(), this.pageSize(), this.sort()).subscribe({
      next: (page) => {
        this.appointments.set(page.data);
        this.totalElements.set(page.meta.total_elements);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
