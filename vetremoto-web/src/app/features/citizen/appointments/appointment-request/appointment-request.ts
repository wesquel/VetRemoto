import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { PetService } from '../../pets/pet.service';
import { AppointmentService } from '../appointment.service';
import { PetResponse } from '../../../../shared/models/pet.model';
import { AppointmentType, TriageClassification } from '../../../../shared/models/appointment.model';
import { ErrorResponse } from '../../../../shared/models/api-response.model';

@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    MatButtonModule,
    MatIconModule,
    PageHeader,
  ],
  selector: 'app-appointment-request',
  styleUrl: './appointment-request.scss',
  templateUrl: './appointment-request.html',
})
export class AppointmentRequest {
  private readonly fb = inject(FormBuilder);
  private readonly petService = inject(PetService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly pets = signal<PetResponse[]>([]);
  protected readonly loadingPets = signal(true);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    petId: ['', [Validators.required]],
    reasonText: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    triageClassification: ['routine' as TriageClassification, [Validators.required]],
    appointmentType: ['on_demand' as AppointmentType, [Validators.required]],
    scheduledAt: [''],
  });

  constructor() {
    this.petService.list(0, 100).subscribe({
      next: (page) => {
        this.pets.set(page.data.filter((pet) => pet.status === 'active'));
        this.loadingPets.set(false);
      },
      error: () => this.loadingPets.set(false),
    });
  }

  protected submit(): void {
    const isScheduled = this.form.controls.appointmentType.value === 'scheduled';
    if (isScheduled && !this.form.controls.scheduledAt.value) {
      this.form.controls.scheduledAt.setErrors({ required: true });
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const raw = this.form.getRawValue();

    this.appointmentService
      .create({
        pet_id: raw.petId,
        reason_text: raw.reasonText,
        triage_classification: raw.triageClassification,
        appointment_type: raw.appointmentType,
        scheduled_at: isScheduled ? new Date(raw.scheduledAt).toISOString() : undefined,
      })
      .subscribe({
        next: (appointment) => {
          this.saving.set(false);
          this.router.navigate(['/cidadao/atendimentos', appointment.id]);
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.showError(error);
        },
      });
  }

  private showError(error: unknown): void {
    const message =
      error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message
        ? (error.error as ErrorResponse).message
        : 'Não foi possível enviar sua solicitação. Tente novamente.';
    this.snackBar.open(message, 'Fechar', { duration: 5000 });
  }
}
