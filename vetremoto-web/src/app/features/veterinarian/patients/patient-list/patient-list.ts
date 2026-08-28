import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { AppointmentService } from '../../../citizen/appointments/appointment.service';
import { PatientSummary } from '../../../../shared/models/appointment.model';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';

/**
 * "Meus Pacientes" — pets distintos com pelo menos um atendimento assumido
 * pelo veterinário atual (`GET /appointments/me/patients`). Cada card leva
 * pro histórico completo do pet, que reaproveita `MedicalRecordTimeline`
 * (mesmo componente usado pelo cidadão) sob `/veterinario/pacientes/:petId/historico`.
 */
@Component({
  imports: [MatProgressBarModule, PageHeader, EmptyState, DateBrPipe],
  selector: 'app-patient-list',
  styleUrl: './patient-list.scss',
  templateUrl: './patient-list.html',
})
export class PatientList {
  private readonly appointmentService = inject(AppointmentService);
  private readonly router = inject(Router);

  protected readonly patients = signal<PatientSummary[]>([]);
  protected readonly loading = signal(true);

  constructor() {
    this.appointmentService.listMyPatients().subscribe({
      next: (patients) => {
        this.patients.set(patients);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected speciesIcon(species: PatientSummary['pet_species']): string {
    return species === 'cat' ? 'ph-cat' : 'ph-dog';
  }

  protected openHistory(patient: PatientSummary): void {
    this.router.navigate(['/veterinario/pacientes', patient.pet_id, 'historico']);
  }
}
