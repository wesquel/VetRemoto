import { Component, inject, input, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription, timer } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ConsultationService } from '../../../features/veterinarian/consultations/consultation.service';
import { AuthStore } from '../../../core/store/auth.store';
import { MessageResponse } from '../../models/consultation.model';
import { AttachmentResponse } from '../../models/appointment.model';
import { DsButton } from '../../ui/button/ds-button';
import { DsIconButton } from '../../ui/icon-button/ds-icon-button';
import { EmptyState } from '../empty-state/empty-state';
import { DateBrPipe } from '../../pipes/date-br.pipe';

const POLL_INTERVAL_MS = 5000;

/**
 * Chat de texto + anexos durante a teleconsulta — mesmo padrão de polling
 * "tempo real falso" já usado em `NotificationList`/`AppointmentDetail` (sem
 * WebSocket/SSE no backend). Reusado tanto pelo cidadão (`AppointmentDetail`)
 * quanto pelo veterinário (`ConsultationPage`) — só precisa do `consultationId`,
 * a autorização (dono do atendimento, vet atribuído ou staff) é toda resolvida
 * no backend.
 */
@Component({
  imports: [FormsModule, DsButton, DsIconButton, EmptyState, DateBrPipe],
  selector: 'app-consultation-chat',
  styleUrl: './consultation-chat.scss',
  templateUrl: './consultation-chat.html',
})
export class ConsultationChat implements OnDestroy {
  private readonly consultationService = inject(ConsultationService);
  private readonly authStore = inject(AuthStore);
  private readonly snackBar = inject(MatSnackBar);

  readonly consultationId = input.required<string>();

  protected readonly messages = signal<MessageResponse[]>([]);
  protected readonly attachments = signal<AttachmentResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly sending = signal(false);
  protected readonly uploadingAttachment = signal(false);
  protected readonly announcement = signal('');
  protected draftMessage = '';

  private pollSubscription: Subscription | null = null;

  constructor() {
    this.startPolling();
  }

  ngOnDestroy(): void {
    this.pollSubscription?.unsubscribe();
  }

  protected isMine(message: MessageResponse): boolean {
    return message.sender_user_id === this.authStore.user()?.id;
  }

  protected send(): void {
    const body = this.draftMessage.trim();
    if (!body) {
      return;
    }

    this.sending.set(true);
    this.consultationService.sendMessage(this.consultationId(), { body }).subscribe({
      next: (message) => {
        this.messages.update((list) => [...list, message]);
        this.draftMessage = '';
        this.sending.set(false);
      },
      error: () => {
        this.sending.set(false);
        this.snackBar.open('Não foi possível enviar a mensagem. Tente novamente.', 'Fechar', { duration: 5000 });
      },
    });
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    this.uploadingAttachment.set(true);
    this.consultationService.uploadAttachment(this.consultationId(), file).subscribe({
      next: (attachment) => {
        this.attachments.update((list) => [...list, attachment]);
        this.uploadingAttachment.set(false);
      },
      error: () => {
        this.uploadingAttachment.set(false);
        this.snackBar.open('Não foi possível enviar o anexo. Tente novamente.', 'Fechar', { duration: 5000 });
      },
    });
  }

  private startPolling(): void {
    this.pollSubscription = timer(0, POLL_INTERVAL_MS).subscribe(() => this.load());
  }

  private load(): void {
    const isFirstLoad = this.loading();
    this.consultationService.listMessages(this.consultationId()).subscribe({
      next: (messages) => {
        const added = messages.length - this.messages().length;
        if (!isFirstLoad && added > 0) {
          this.announcement.set(added === 1 ? '1 nova mensagem' : `${added} novas mensagens`);
        }
        this.messages.set(messages);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    this.consultationService.listAttachments(this.consultationId()).subscribe({
      next: (attachments) => this.attachments.set(attachments),
    });
  }
}
