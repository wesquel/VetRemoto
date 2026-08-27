import { Component, inject, input, OnDestroy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { NotificationService } from '../../../core/notifications/notification.service';

const POLL_INTERVAL_MS = 30000;
/**
 * Não existe endpoint de contagem — conta client-side sobre uma página
 * grande o bastante pra cobrir o volume real do sistema (poucas notificações
 * por usuário na prática; ver debitos-tecnicos.md se isso mudar).
 */
const COUNT_PAGE_SIZE = 100;

/**
 * Sino de notificações do cabeçalho (`AppLayout`), visível em qualquer
 * perfil — `NotificationController` não tem restrição de papel. Sem campo de
 * "não lida" no backend — conta `status !== 'read'`, mesma regra da lista.
 */
@Component({
  imports: [RouterLink, MatIconModule, MatBadgeModule, MatButtonModule],
  selector: 'app-notification-badge',
  styleUrl: './notification-badge.scss',
  templateUrl: './notification-badge.html',
})
export class NotificationBadge implements OnDestroy {
  private readonly notificationService = inject(NotificationService);

  readonly route = input.required<string>();

  protected readonly unreadCount = signal(0);

  private readonly pollSubscription: Subscription;

  constructor() {
    this.pollSubscription = timer(0, POLL_INTERVAL_MS)
      .pipe(switchMap(() => this.notificationService.list(0, COUNT_PAGE_SIZE)))
      .subscribe({
        next: (page) => {
          this.unreadCount.set(page.data.filter((notification) => notification.status !== 'read').length);
        },
      });
  }

  ngOnDestroy(): void {
    this.pollSubscription.unsubscribe();
  }
}
