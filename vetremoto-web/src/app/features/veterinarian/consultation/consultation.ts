import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppointmentService } from '../../citizen/appointments/appointment.service';
import { PetService } from '../../citizen/pets/pet.service';
import { MedicalRecordService } from '../../citizen/medical-records/medical-record.service';
import { ConsultationService } from '../consultations/consultation.service';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { DsInput } from '../../../shared/ui/input/ds-input';
import { DsButton } from '../../../shared/ui/button/ds-button';
import { DsIconButton } from '../../../shared/ui/icon-button/ds-icon-button';
import { Alert } from '../../../shared/ui/alert/alert';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { DateBrPipe } from '../../../shared/pipes/date-br.pipe';
import { AppointmentResponse, AttachmentResponse } from '../../../shared/models/appointment.model';
import { PetResponse } from '../../../shared/models/pet.model';
import {
  MedicalRecordResponse,
  MedicalRecordSummary,
  PrescriptionItemInput,
  PrescriptionResponse,
} from '../../../shared/models/medical-record.model';
import { ErrorResponse } from '../../../shared/models/api-response.model';

/**
 * Combina o fluxo inteiro do atendimento numa página só: iniciar consulta →
 * prontuário com auto-save → prescrição → encerrar. Sem endpoint no backend
 * pra buscar um prontuário pela `consultation_id` (só por `id` do próprio
 * prontuário) — se o veterinário atualizar a página no meio de um
 * atendimento já iniciado, não há como recuperar o formulário aqui (ver
 * `debitos-tecnicos.md`); a tela avisa e direciona pro Prontuário do pet.
 */
@Component({
  imports: [
    ReactiveFormsModule,
    MatProgressBarModule,
    PageHeader,
    DsInput,
    DsButton,
    DsIconButton,
    Alert,
    EmptyState,
    DateBrPipe,
  ],
  selector: 'app-consultation',
  styleUrl: './consultation.scss',
  templateUrl: './consultation.html',
})
export class ConsultationPage {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly appointmentService = inject(AppointmentService);
  private readonly petService = inject(PetService);
  private readonly medicalRecordService = inject(MedicalRecordService);
  private readonly consultationService = inject(ConsultationService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  private readonly appointmentId = this.route.snapshot.paramMap.get('id') ?? '';

  protected readonly appointment = signal<AppointmentResponse | null>(null);
  protected readonly pet = signal<PetResponse | null>(null);
  protected readonly medicalRecord = signal<MedicalRecordResponse | null>(null);
  protected readonly prescriptions = signal<PrescriptionResponse[]>([]);
  protected readonly patientHistory = signal<MedicalRecordSummary[]>([]);
  protected readonly attachments = signal<AttachmentResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly starting = signal(false);
  protected readonly ending = signal(false);
  protected readonly saving = signal(false);
  protected readonly pendingItems = signal<PrescriptionItemInput[]>([]);
  protected readonly addingPrescription = signal(false);
  protected readonly downloadingId = signal<string | null>(null);
  protected readonly blockedMessage = signal<string | null>(null);

  protected readonly recordForm = this.fb.nonNullable.group({
    queixa: [''],
    anamnese: [''],
    avaliacao: [''],
    diagnostico: [''],
    conduta: [''],
  });

  protected readonly prescriptionForm = this.fb.nonNullable.group({
    medication: ['', Validators.required],
    dosage: [''],
    frequency: [''],
    duration: [''],
  });

  constructor() {
    this.appointmentService.get(this.appointmentId).subscribe({
      next: (appointment) => {
        this.appointment.set(appointment);
        this.petService.get(appointment.pet_id).subscribe({ next: (pet) => this.pet.set(pet) });
        this.medicalRecordService
          .timeline(appointment.pet_id, 0, 5)
          .subscribe({ next: (page) => this.patientHistory.set(page.data) });
        this.appointmentService
          .listAttachments(this.appointmentId)
          .subscribe({ next: (attachments) => this.attachments.set(attachments) });
        this.loading.set(false);

        if (appointment.status === 'in_progress') {
          this.blockedMessage.set(
            'Este atendimento já está em andamento (provavelmente a página foi atualizada). Não é possível recuperar o formulário do prontuário aqui — encerre pelo botão abaixo e complete o registro pelo Prontuário do pet, se precisar.',
          );
        } else if (appointment.status !== 'queued' && appointment.status !== 'scheduled') {
          this.blockedMessage.set('Este atendimento não está mais disponível para edição.');
        }
      },
      error: () => this.loading.set(false),
    });

    this.recordForm.valueChanges.pipe(debounceTime(1200)).subscribe(() => this.autosave());
  }

  protected openFullHistory(): void {
    const petId = this.pet()?.id;
    if (petId) {
      this.router.navigate(['/veterinario/pacientes', petId, 'historico']);
    }
  }

  protected startConsultation(): void {
    this.starting.set(true);
    this.consultationService.start(this.appointmentId).subscribe({
      next: (consultation) => {
        this.medicalRecordService.create({ consultation_id: consultation.id }).subscribe({
          next: (record) => {
            this.medicalRecord.set(record);
            this.starting.set(false);
            this.appointment.update((current) => (current ? { ...current, status: 'in_progress' } : current));
          },
          error: (error: unknown) => {
            this.starting.set(false);
            if (error instanceof HttpErrorResponse && error.status === 409) {
              this.blockedMessage.set(
                'Já existe um prontuário para este atendimento (provavelmente criado antes de uma atualização de página). Revise pelo Prontuário do pet.',
              );
            } else {
              this.showError(error);
            }
          },
        });
      },
      error: (error: unknown) => {
        this.starting.set(false);
        this.showError(error);
      },
    });
  }

  /** Só acrescenta à lista local — nenhuma chamada HTTP ainda (a prescrição é uma só, com todos os itens juntos). */
  protected addPendingItem(): void {
    if (this.prescriptionForm.invalid) {
      this.prescriptionForm.markAllAsTouched();
      return;
    }

    const raw = this.prescriptionForm.getRawValue();
    this.pendingItems.update((items) => [
      ...items,
      {
        medication: raw.medication,
        dosage: raw.dosage || undefined,
        frequency: raw.frequency || undefined,
        duration: raw.duration || undefined,
      },
    ]);
    this.prescriptionForm.reset({ medication: '', dosage: '', frequency: '', duration: '' });
  }

  protected removePendingItem(index: number): void {
    this.pendingItems.update((items) => items.filter((_, i) => i !== index));
  }

  protected issuePrescription(): void {
    const record = this.medicalRecord();
    const items = this.pendingItems();
    if (!record || items.length === 0) {
      return;
    }

    this.addingPrescription.set(true);
    this.medicalRecordService.createPrescription(record.id, { items }).subscribe({
      next: (prescription) => {
        this.prescriptions.update((list) => [...list, prescription]);
        this.pendingItems.set([]);
        this.addingPrescription.set(false);
        this.snackBar.open('Prescrição emitida.', 'Fechar', { duration: 4000 });
      },
      error: (error: unknown) => {
        this.addingPrescription.set(false);
        this.showError(error);
      },
    });
  }

  protected downloadPrescription(prescription: PrescriptionResponse): void {
    this.downloadingId.set(prescription.id);
    this.medicalRecordService.getPrescriptionPdf(prescription.id).subscribe({
      next: (pdf) => {
        this.downloadingId.set(null);
        if (pdf.file_url.startsWith('local-dev://')) {
          this.snackBar.open(
            'Download de PDF só funciona em produção — este ambiente ainda usa armazenamento local de teste.',
            'Fechar',
            { duration: 6000 },
          );
          return;
        }
        window.open(pdf.file_url, '_blank');
      },
      error: () => {
        this.downloadingId.set(null);
        this.snackBar.open('Não foi possível gerar o PDF da receita.', 'Fechar', { duration: 5000 });
      },
    });
  }

  protected endConsultation(): void {
    this.dialog
      .open(ConfirmDialog, {
        data: {
          title: 'Encerrar atendimento',
          message: 'Depois de encerrado, o prontuário não pode mais ser editado. Confirma o encerramento?',
          confirmLabel: 'Encerrar',
        },
      })
      .afterClosed()
      .subscribe((confirmed: boolean | undefined) => {
        if (!confirmed) {
          return;
        }
        this.ending.set(true);
        this.consultationService.end(this.appointmentId).subscribe({
          next: () => {
            this.ending.set(false);
            this.snackBar.open('Atendimento encerrado.', 'Fechar', { duration: 4000 });
            this.router.navigateByUrl('/veterinario/dashboard');
          },
          error: (error: unknown) => {
            this.ending.set(false);
            this.showError(error);
          },
        });
      });
  }

  private autosave(): void {
    const record = this.medicalRecord();
    if (!record) {
      return;
    }
    this.saving.set(true);
    this.medicalRecordService.update(record.id, this.recordForm.getRawValue()).subscribe({
      next: (updated) => {
        this.medicalRecord.set(updated);
        this.saving.set(false);
      },
      error: () => this.saving.set(false),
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
