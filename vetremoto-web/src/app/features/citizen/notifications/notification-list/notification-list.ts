import { Component, inject, OnDestroy, signal } from '@angular/core';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Subscription, timer } from 'rxjs';
import { NotificationService } from '../../../../core/notifications/notification.service';
import { NotificationChannel, NotificationResponse } from '../../../../shared/models/notification.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { NotificationMessagePipe } from '../../../../shared/pipes/notification-message.pipe';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';

const CHANNEL_ICONS: Record<NotificationChannel, string> = {
  app: 'notifications',
  sms: 'sms',
  whatsapp: 'chat',
  email: 'email',
};

const POLL_INTERVAL_MS = 30000;

/**
 * Sem campo de "não lida" separado no backend — usa `status !== 'read'`.
 * Sem SSE/WebSocket (roadmap) — atualiza sozinha por polling simples a cada
 * 30s enquanto a tela estiver aberta, sem piscar o spinner de carregamento
 * nas atualizações silenciosas (só na primeira carga e na troca de página).
 */
@Component({
  imports: [
    MatListModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
    NotificationMessagePipe,
    DateBrPipe,
  ],
  selector: 'app-notification-list',
  styleUrl: './notification-list.scss',
  templateUrl: './notification-list.html',
})
export class NotificationList implements OnDestroy {
  private readonly notificationService = inject(NotificationService);

  protected readonly notifications = signal<NotificationResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(20);
  protected readonly totalElements = signal(0);
  protected readonly channelIcons = CHANNEL_ICONS;

  private pollSubscription: Subscription | null = null;

  constructor() {
    this.load(true);
    this.startPolling();
  }

  ngOnDestroy(): void {
    this.pollSubscription?.unsubscribe();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load(true);
  }

  protected markRead(notification: NotificationResponse): void {
    if (notification.status === 'read') {
      return;
    }
    this.notificationService.markRead(notification.id).subscribe({
      next: (updated) => {
        this.notifications.update((list) =>
          list.map((item) => (item.id === updated.id ? updated : item)),
        );
      },
    });
  }

  private startPolling(): void {
    this.pollSubscription = timer(POLL_INTERVAL_MS, POLL_INTERVAL_MS).subscribe(() => this.load(false));
  }

  private load(showSpinner: boolean): void {
    if (showSpinner) {
      this.loading.set(true);
    }
    this.notificationService.list(this.pageIndex(), this.pageSize()).subscribe({
      next: (page) => {
        this.notifications.set(page.data);
        this.totalElements.set(page.meta.total_elements);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
