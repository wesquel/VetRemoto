import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, Subscription, switchMap, timer } from 'rxjs';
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
import { ConsultationChat } from '../../../shared/components/consultation-chat/consultation-chat';
import { ConsultationVideo } from '../../../shared/components/consultation-video/consultation-video';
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
 * prontuário com auto-save → prescrição → encerrar. Se o veterinário
 * atualizar a página no meio de um atendimento já iniciado (ou colidir com
 * uma criação duplicada de prontuário), `GET /medical-records/by-consultation/
 * {id}` recupera o registro real e repopula o formulário — `blockedMessage`
 * fica reservado só pro caso em que o atendimento não está mais disponível
 * pra edição (já concluído/cancelado).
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
    ConsultationChat,
    ConsultationVideo,
  ],
  selector: 'app-consultation',
  styleUrl: './consultation.scss',
  templateUrl: './consultation.html',
})
export class ConsultationPage implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly appointmentService = inject(AppointmentService);
  private readonly petService = inject(PetService);
  private readonly medicalRecordService = inject(MedicalRecordService);
  private readonly consultationService = inject(ConsultationService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly appointmentId = this.route.snapshot.paramMap.get('id') ?? '';

  protected readonly appointment = signal<AppointmentResponse | null>(null);
  protected readonly pet = signal<PetResponse | null>(null);
  protected readonly medicalRecord = signal<MedicalRecordResponse | null>(null);
  protected readonly prescriptions = signal<PrescriptionResponse[]>([]);
  protected readonly patientHistory = signal<MedicalRecordSummary[]>([]);
  protected readonly attachments = signal<AttachmentResponse[]>([]);
  protected readonly consultationId = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly starting = signal(false);
  protected readonly ending = signal(false);
  protected readonly saving = signal(false);
  protected readonly pendingItems = signal<PrescriptionItemInput[]>([]);
  protected readonly addingPrescription = signal(false);
  protected readonly downloadingId = signal<string | null>(null);
  protected readonly blockedMessage = signal<string | null>(null);
  protected readonly prontuarioOpen = signal(true);

  /** Enquanto o cidadão foi chamado mas ainda não entrou. */
  protected readonly awaitingCitizen = computed(() => this.appointment()?.status === 'awaiting_citizen');
  private readonly acceptDeadline = signal<string | null>(null);
  private readonly now = signal(Date.now());
  private readonly ticker = setInterval(() => this.now.set(Date.now()), 1000);
  protected readonly acceptCountdown = computed(() => {
    const deadline = this.acceptDeadline();
    if (!deadline) {
      return null;
    }
    const secs = Math.max(0, Math.round((Date.parse(deadline) - this.now()) / 1000));
    return `${Math.floor(secs / 60)}:${(secs % 60).toString().padStart(2, '0')}`;
  });
  private awaitPollSubscription: Subscription | null = null;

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

  /** Nível da prescrição inteira (não de cada item) — por isso fora do prescriptionForm. */
  protected readonly prescriptionNotes = this.fb.nonNullable.control('');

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
        this.handleStatus(appointment);
      },
      error: () => this.loading.set(false),
    });

    this.recordForm.valueChanges.pipe(debounceTime(1200)).subscribe(() => this.autosave());
  }

  ngOnDestroy(): void {
    clearInterval(this.ticker);
    this.awaitPollSubscription?.unsubscribe();
  }

  /** Decide o modo da tela a partir do status do atendimento. */
  private handleStatus(appointment: AppointmentResponse): void {
    if (appointment.status === 'in_progress') {
      this.recoverInProgress();
      return;
    }
    if (appointment.status === 'awaiting_citizen') {
      this.startAwaitingPoll();
      return;
    }
    if (appointment.status !== 'queued' && appointment.status !== 'scheduled') {
      this.blockedMessage.set(
        appointment.status === 'no_show'
          ? 'O cidadão não entrou a tempo. Volte à fila e chame o próximo.'
          : 'Este atendimento não está mais disponível para edição.',
      );
    }
  }

  private recoverInProgress(): void {
    this.consultationService.getByAppointment(this.appointmentId).subscribe({
      next: (consultation) => {
        this.consultationId.set(consultation.id);
        this.medicalRecordService.getByConsultation(consultation.id).subscribe({
          next: (record) => this.applyRecoveredRecord(record),
          error: (error: unknown) => {
            if (error instanceof HttpErrorResponse && error.status === 404) {
              // O atendimento entrou em andamento pela fila ("Chamar próximo" →
              // cidadão "Entrar no atendimento"), sem ninguém passar pelo botão
              // "Iniciar atendimento" que cria o prontuário. Cria agora — senão
              // o prontuário e a prescrição nunca aparecem pro veterinário.
              this.createRecordForRecoveredConsultation(consultation.id);
              return;
            }
            this.blockedMessage.set(
              'Este atendimento está em andamento, mas não foi possível recuperar o prontuário. Tente novamente ou complete o registro pelo Prontuário do pet.',
            );
          },
        });
      },
    });
  }

  /** Cria o prontuário de um atendimento já `in_progress` (fluxo de fila) que ainda não tem um. */
  private createRecordForRecoveredConsultation(consultationId: string): void {
    this.medicalRecordService.create({ consultation_id: consultationId }).subscribe({
      next: (record) => this.medicalRecord.set(record),
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 409) {
          // Corrida com outra aba/refresh: o prontuário já foi criado nesse meio-tempo.
          this.medicalRecordService.getByConsultation(consultationId).subscribe({
            next: (record) => this.applyRecoveredRecord(record),
            error: () =>
              this.blockedMessage.set(
                'Este atendimento está em andamento, mas não foi possível recuperar o prontuário. Tente novamente ou complete o registro pelo Prontuário do pet.',
              ),
          });
          return;
        }
        this.blockedMessage.set(
          'Este atendimento está em andamento, mas não foi possível abrir o prontuário. Tente novamente ou complete o registro pelo Prontuário do pet.',
        );
      },
    });
  }

  /**
   * Cidadão chamado mas ainda não entrou: mostra o aviso + countdown e faz um
   * poll leve até ele entrar (`in_progress` → segue o fluxo normal) ou o tempo
   * estourar (`no_show` → bloqueia com aviso pra voltar à fila).
   */
  private startAwaitingPoll(): void {
    this.appointmentService
      .queueStatus(this.appointmentId)
      .subscribe({ next: (queue) => this.acceptDeadline.set(queue.accept_deadline ?? null) });

    this.awaitPollSubscription = timer(5000, 5000)
      .pipe(switchMap(() => this.appointmentService.get(this.appointmentId)))
      .subscribe({
        next: (appointment) => {
          if (appointment.status === 'awaiting_citizen') {
            return;
          }
          this.awaitPollSubscription?.unsubscribe();
          this.appointment.set(appointment);
          this.handleStatus(appointment);
        },
      });
  }

  protected openFullHistory(): void {
    const petId = this.pet()?.id;
    if (petId) {
      this.router.navigate(['/veterinario/pacientes', petId, 'historico']);
    }
  }

  protected toggleProntuario(): void {
    this.prontuarioOpen.update((v) => !v);
  }

  protected startConsultation(): void {
    this.starting.set(true);
    this.consultationService.start(this.appointmentId).subscribe({
      next: (consultation) => {
        this.consultationId.set(consultation.id);
        this.medicalRecordService.create({ consultation_id: consultation.id }).subscribe({
          next: (record) => {
            this.medicalRecord.set(record);
            this.starting.set(false);
            this.appointment.update((current) => (current ? { ...current, status: 'in_progress' } : current));
          },
          error: (error: unknown) => {
            this.starting.set(false);
            if (error instanceof HttpErrorResponse && error.status === 409) {
              // Prontuário já existe pra essa consultation (provavelmente criado antes de
              // uma atualização de página) — recupera em vez de travar a tela.
              this.medicalRecordService.getByConsultation(consultation.id).subscribe({
                next: (record) => {
                  this.applyRecoveredRecord(record);
                  this.appointment.update((current) => (current ? { ...current, status: 'in_progress' } : current));
                },
                error: () => this.showError(error),
              });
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
    const notes = this.prescriptionNotes.value.trim() || undefined;
    this.medicalRecordService.createPrescription(record.id, { items, notes }).subscribe({
      next: (prescription) => {
        this.prescriptions.update((list) => [...list, prescription]);
        this.pendingItems.set([]);
        this.prescriptionNotes.reset('');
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

  /** Repopula o prontuário + formulário + prescrições já emitidas a partir de um registro recuperado. */
  private applyRecoveredRecord(record: MedicalRecordResponse): void {
    this.medicalRecord.set(record);
    this.recordForm.patchValue({
      queixa: record.queixa ?? '',
      anamnese: record.anamnese ?? '',
      avaliacao: record.avaliacao ?? '',
      diagnostico: record.diagnostico ?? '',
      conduta: record.conduta ?? '',
    });
    this.medicalRecordService.listPrescriptions(record.id).subscribe({
      next: (prescriptions) => this.prescriptions.set(prescriptions),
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
