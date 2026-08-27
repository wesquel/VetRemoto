import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppointmentService } from '../../citizen/appointments/appointment.service';
import { PetService } from '../../citizen/pets/pet.service';
import { AppointmentResponse } from '../../../shared/models/appointment.model';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { StatusLabelPipe } from '../../../shared/pipes/status-label.pipe';
import { DateBrPipe } from '../../../shared/pipes/date-br.pipe';

/**
 * `GET /appointments` já vem filtrado pelo backend pra veterinário: fila
 * `queued` sem `vet_id` (disponível pra assumir) + os próprios atendimentos
 * já atribuídos, em qualquer status. Como a query já garante isso, basta
 * separar por `vet_id == null` — não há como (nem necessidade de) descobrir
 * o próprio `vet_id` no cliente pra comparar.
 */
@Component({
  imports: [
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
    StatusLabelPipe,
    DateBrPipe,
  ],
  selector: 'app-queue',
  styleUrl: './queue.scss',
  templateUrl: './queue.html',
})
export class Queue {
  private readonly appointmentService = inject(AppointmentService);
  private readonly petService = inject(PetService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly appointments = signal<AppointmentResponse[]>([]);
  protected readonly petNamesById = signal<Record<string, string>>({});
  protected readonly loading = signal(true);
  protected readonly claimingId = signal<string | null>(null);

  protected readonly waiting = computed(() =>
    this.appointments().filter((appointment) => !appointment.vet_id),
  );
  protected readonly mine = computed(() =>
    this.appointments().filter((appointment) => appointment.vet_id),
  );

  constructor() {
    this.load();
  }

  protected petName(petId: string): string {
    return this.petNamesById()[petId] ?? 'Pet';
  }

  protected claim(appointment: AppointmentResponse): void {
    this.claimingId.set(appointment.id);
    this.appointmentService.assign(appointment.id).subscribe({
      next: (updated) => {
        this.claimingId.set(null);
        this.appointments.update((list) =>
          list.map((item) => (item.id === updated.id ? updated : item)),
        );
      },
      error: () => {
        this.claimingId.set(null);
        this.snackBar.open(
          'Não foi possível assumir — outro veterinário pode já ter pego este atendimento.',
          'Fechar',
          { duration: 5000 },
        );
        this.load();
      },
    });
  }

  protected openConsultation(appointment: AppointmentResponse): void {
    this.router.navigate(['/veterinario/atendimentos', appointment.id]);
  }

  private load(): void {
    this.loading.set(true);
    this.appointmentService.list(0, 50).subscribe({
      next: (page) => {
        this.appointments.set(page.data);
        this.loadPetNames(page.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private loadPetNames(appointments: AppointmentResponse[]): void {
    const uniquePetIds = [...new Set(appointments.map((appointment) => appointment.pet_id))];
    if (uniquePetIds.length === 0) {
      return;
    }

    forkJoin(uniquePetIds.map((petId) => this.petService.get(petId))).subscribe({
      next: (pets) => {
        this.petNamesById.set(Object.fromEntries(pets.map((pet) => [pet.id, pet.name])));
      },
    });
  }
}
