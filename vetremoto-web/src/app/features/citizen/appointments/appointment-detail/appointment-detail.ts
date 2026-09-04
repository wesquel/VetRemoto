import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of, Subscription, switchMap, timer } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { DsButton } from '../../../../shared/ui/button/ds-button';
import { Alert } from '../../../../shared/ui/alert/alert';
import { StatusLabelPipe } from '../../../../shared/pipes/status-label.pipe';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';
import { UploadPanel } from '../../../../shared/components/upload-panel/upload-panel';
import { QueueWaitingPanel } from '../../../../shared/components/queue-waiting-panel/queue-waiting-panel';
import { ConsultationChat } from '../../../../shared/components/consultation-chat/consultation-chat';
import { ConsultationVideo } from '../../../../shared/components/consultation-video/consultation-video';
import { AppointmentService } from '../appointment.service';
import { PetService } from '../../pets/pet.service';
import { ConsultationService } from '../../../veterinarian/consultations/consultation.service';
import {
  AppointmentResponse,
  AppointmentStatus,
  AttachmentResponse,
  QueueStatusResponse,
} from '../../../../shared/models/appointment.model';
import { PetResponse } from '../../../../shared/models/pet.model';

const POLL_INTERVAL_MS = 5000;
const TERMINAL_STATUSES: AppointmentStatus[] = ['completed', 'cancelled', 'no_show'];
const WAITING_STATUSES: AppointmentStatus[] = ['queued', 'awaiting_citizen'];

const MIME_LABELS: Record<string, string> = {
  'application/pdf': 'Documento PDF',
  'image/jpeg': 'Imagem JPEG',
  'image/png': 'Imagem PNG',
};

const STATUS_MESSAGES: Partial<Record<AppointmentStatus, string>> = {
  scheduled: 'Seu atendimento está agendado.',
  in_progress: 'Sua consulta está em andamento com o veterinário.',
  completed: 'Atendimento concluído.',
  cancelled: 'Este atendimento foi cancelado.',
  no_show: 'Não comparecimento registrado.',
};

/**
 * Fila/aguardando + estado de consulta. Sem SSE/WebSocket no backend ainda —
 * a atualização é por polling simples em `GET /appointments/{id}`, que para
 * assim que o status chega num estado terminal. Quando o status vira
 * `in_progress`, busca a consultation via `GET /consultations/by-appointment/{id}`
 * (única rota que o cidadão tem pra alcançá-la) e mostra o chat da consulta —
 * vídeo continua sendo stub local (Chime SDK fica pra Fase 6 do backend).
 */
@Component({
  imports: [
    RouterLink,
    PageHeader,
    StatusBadge,
    DsButton,
    Alert,
    StatusLabelPipe,
    DateBrPipe,
    UploadPanel,
    QueueWaitingPanel,
    ConsultationChat,
    ConsultationVideo,
  ],
  selector: 'app-appointment-detail',
  styleUrl: './appointment-detail.scss',
  templateUrl: './appointment-detail.html',
})
export class AppointmentDetail implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly appointmentService = inject(AppointmentService);
  private readonly petService = inject(PetService);
  private readonly consultationService = inject(ConsultationService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly appointment = signal<AppointmentResponse | null>(null);
  protected readonly pet = signal<PetResponse | null>(null);
  protected readonly attachments = signal<AttachmentResponse[]>([]);
  protected readonly consultationId = signal<string | null>(null);
  protected readonly queueStatus = signal<QueueStatusResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly cancelling = signal(false);
  protected readonly joining = signal(false);
  protected readonly notFound = signal(false);
  protected readonly uploadingAttachment = signal(false);
  protected readonly statusMessages = STATUS_MESSAGES;

  protected readonly isWaiting = computed(() => {
    const appointment = this.appointment();
    return !!appointment && WAITING_STATUSES.includes(appointment.status);
  });

  protected readonly attachmentRows = computed(() =>
    this.attachments().map((attachment) => ({
      name: MIME_LABELS[attachment.mime_type] ?? attachment.mime_type,
      href: attachment.url,
    })),
  );

  protected readonly canUploadAttachments = computed(() => {
    const appointment = this.appointment();
    return !!appointment && !TERMINAL_STATUSES.includes(appointment.status);
  });

  protected readonly showEmergencyBanner = computed(() => {
    const appointment = this.appointment();
    return appointment?.triage_classification === 'emergency_redirect' && !TERMINAL_STATUSES.includes(appointment.status);
  });

  private pollSubscription: Subscription | null = null;

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.startPolling(id);
    }
  }

  ngOnDestroy(): void {
    this.pollSubscription?.unsubscribe();
  }

  protected cancel(): void {
    const appointment = this.appointment();
    if (!appointment) {
      return;
    }

    this.dialog
      .open(ConfirmDialog, {
        data: {
          title: 'Cancelar solicitação',
          message: 'Tem certeza que deseja cancelar este atendimento?',
          confirmLabel: 'Cancelar atendimento',
          destructive: true,
        },
      })
      .afterClosed()
      .subscribe((confirmed: boolean | undefined) => {
        if (!confirmed) {
          return;
        }
        this.cancelling.set(true);
        this.appointmentService.cancel(appointment.id).subscribe({
          next: (updated) => {
            this.pollSubscription?.unsubscribe();
            this.appointment.set(updated);
            this.cancelling.set(false);
          },
          error: () => {
            this.cancelling.set(false);
            this.snackBar.open('Não foi possível cancelar. Tente novamente.', 'Fechar', {
              duration: 5000,
            });
          },
        });
      });
  }

  protected uploadAttachments(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    const appointment = this.appointment();
    if (files.length === 0 || !appointment) {
      return;
    }

    this.uploadingAttachment.set(true);
    const uploads = files.map((file) =>
      this.appointmentService.uploadAttachment(appointment.id, file).pipe(catchError(() => of(null))),
    );

    forkJoin(uploads).subscribe((results) => {
      this.uploadingAttachment.set(false);
      const uploaded = results.filter((result) => result !== null);
      if (uploaded.length > 0) {
        this.attachments.update((current) => [...current, ...uploaded]);
      }
      const failures = results.length - uploaded.length;
      if (failures > 0) {
        this.snackBar.open(`${failures} de ${files.length} anexo(s) não puderam ser enviados. Tente novamente.`, 'Fechar', {
          duration: 5000,
        });
      }
    });
  }

  /** "Entrar no atendimento" — só habilitado quando já foi chamado (`awaiting_citizen`). */
  protected onJoin(): void {
    const appointment = this.appointment();
    if (!appointment || this.joining()) {
      return;
    }
    this.joining.set(true);
    this.appointmentService.joinCall(appointment.id).subscribe({
      next: (updated) => {
        this.joining.set(false);
        this.appointment.set(updated); // o próximo tick já resolve a consultation
      },
      error: () => {
        this.joining.set(false);
        this.snackBar.open(
          'O tempo para entrar acabou. Você voltou para a fila — aguarde ser chamado novamente.',
          'Fechar',
          { duration: 6000 },
        );
      },
    });
  }

  private startPolling(id: string): void {
    this.pollSubscription = timer(0, POLL_INTERVAL_MS)
      .pipe(switchMap(() => this.appointmentService.get(id)))
      .subscribe({
        next: (appointment) => {
          const isFirstLoad = !this.appointment();
          this.loading.set(false);
          this.appointment.set(appointment);
          if (isFirstLoad) {
            this.petService.get(appointment.pet_id).subscribe({ next: (pet) => this.pet.set(pet) });
            this.appointmentService
              .listAttachments(appointment.id)
              .subscribe({ next: (attachments) => this.attachments.set(attachments) });
          }
          if (WAITING_STATUSES.includes(appointment.status)) {
            this.appointmentService
              .queueStatus(appointment.id)
              .subscribe({ next: (queue) => this.queueStatus.set(queue) });
          } else {
            this.queueStatus.set(null);
          }
          if (appointment.status === 'in_progress' && !this.consultationId()) {
            this.consultationService
              .getByAppointment(appointment.id)
              .subscribe({ next: (consultation) => this.consultationId.set(consultation.id) });
          }
          if (TERMINAL_STATUSES.includes(appointment.status)) {
            this.pollSubscription?.unsubscribe();
          }
        },
        error: () => {
          this.loading.set(false);
          this.notFound.set(true);
          this.pollSubscription?.unsubscribe();
        },
      });
  }
}
