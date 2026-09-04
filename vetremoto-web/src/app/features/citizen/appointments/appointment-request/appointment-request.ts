import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { PetService } from '../../pets/pet.service';
import { AppointmentService } from '../appointment.service';
import { PetResponse } from '../../../../shared/models/pet.model';
import { AppointmentType, TriageClassification } from '../../../../shared/models/appointment.model';
import { ErrorResponse } from '../../../../shared/models/api-response.model';
import { DsInput } from '../../../../shared/ui/input/ds-input';
import { DsSelect, DsSelectOption } from '../../../../shared/ui/select/ds-select';
import { DsRadioGroup, DsRadioOption } from '../../../../shared/ui/radio-group/ds-radio-group';
import { DsButton } from '../../../../shared/ui/button/ds-button';
import { Alert } from '../../../../shared/ui/alert/alert';
import { UploadPanel } from '../../../../shared/components/upload-panel/upload-panel';

const TRIAGE_OPTIONS: DsSelectOption[] = [
  { value: 'routine', label: 'Rotina' },
  { value: 'attention', label: 'Atenção — sintomas que preocupam' },
  { value: 'emergency_redirect', label: 'Emergência' },
];

const APPOINTMENT_TYPE_OPTIONS: DsRadioOption[] = [
  { value: 'on_demand', label: 'Assim que possível' },
  { value: 'scheduled', label: 'Agendar horário' },
];

@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PageHeader,
    DsInput,
    DsSelect,
    DsRadioGroup,
    DsButton,
    Alert,
    UploadPanel,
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

  protected readonly triageOptions = TRIAGE_OPTIONS;
  protected readonly appointmentTypeOptions = APPOINTMENT_TYPE_OPTIONS;

  protected readonly pets = signal<PetResponse[]>([]);
  protected readonly loadingPets = signal(true);
  protected readonly saving = signal(false);
  protected readonly attachments = signal<File[]>([]);
  protected readonly attachmentRows = computed(() => this.attachments().map((file) => ({ name: file.name })));

  protected readonly form = this.fb.nonNullable.group({
    petId: ['', [Validators.required]],
    reasonText: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    triageClassification: ['routine' as TriageClassification, [Validators.required]],
    appointmentType: ['on_demand' as AppointmentType, [Validators.required]],
    scheduledAt: [''],
  });

  protected get petOptions(): DsSelectOption[] {
    return this.pets().map((pet) => ({ value: pet.id, label: pet.name }));
  }

  protected onAttachmentsSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length > 0) {
      this.attachments.update((current) => [...current, ...files]);
    }
  }

  protected removeAttachment(index: number): void {
    this.attachments.update((current) => current.filter((_, i) => i !== index));
  }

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
        next: (appointment) => this.uploadAttachmentsThenNavigate(appointment.id),
        error: (error: unknown) => {
          this.saving.set(false);
          this.showError(error);
        },
      });
  }

  /**
   * O atendimento já foi criado nesse ponto — falha ao enviar um anexo não deve
   * travar a navegação, só avisar. Cada upload captura o próprio erro (`catchError`)
   * antes do `forkJoin`, pra um anexo que falhe não cancelar os outros nem impedir
   * a navegação final.
   */
  private uploadAttachmentsThenNavigate(appointmentId: string): void {
    const files = this.attachments();
    if (files.length === 0) {
      this.saving.set(false);
      this.router.navigate(['/cidadao/atendimentos', appointmentId]);
      return;
    }

    const uploads = files.map((file) =>
      this.appointmentService.uploadAttachment(appointmentId, file).pipe(
        map(() => true),
        catchError(() => of(false)),
      ),
    );

    forkJoin(uploads).subscribe((results) => {
      this.saving.set(false);
      const failures = results.filter((succeeded) => !succeeded).length;
      if (failures > 0) {
        this.snackBar.open(
          `${failures} de ${files.length} anexo(s) não puderam ser enviados. Você pode tentar novamente na tela do atendimento.`,
          'Fechar',
          { duration: 6000 },
        );
      }
      this.router.navigate(['/cidadao/atendimentos', appointmentId]);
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
