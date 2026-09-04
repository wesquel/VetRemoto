import {
  Component,
  computed,
  input,
  OnDestroy,
  output,
  signal,
} from '@angular/core';
import { DsButton } from '../../ui/button/ds-button';
import { AppointmentStatus } from '../../models/appointment.model';

/**
 * Herói da tela de espera do cidadão. Dois modos:
 *
 * - `queued` — "Aguardando atendimento", posição na fila, pessoas à frente,
 *   previsão de espera (quando houver) e veterinários disponíveis.
 * - `awaiting_citizen` — "É a sua vez!", botão **Entrar no atendimento** e uma
 *   contagem regressiva até `acceptDeadline` (passado o prazo o backend marca
 *   `no_show`).
 *
 * Puramente apresentacional: os números vêm de `GET .../queue-status` (a tela
 * pai faz o polling) e o clique no botão sai por `(join)`.
 */
@Component({
  imports: [DsButton],
  selector: 'app-queue-waiting-panel',
  styleUrl: './queue-waiting-panel.scss',
  templateUrl: './queue-waiting-panel.html',
})
export class QueueWaitingPanel implements OnDestroy {
  readonly status = input.required<AppointmentStatus>();
  readonly position = input(0);
  readonly peopleAhead = input(0);
  readonly estimatedWaitMinutes = input<number | null | undefined>();
  readonly availableVets = input(0);
  readonly acceptDeadline = input<string | null | undefined>();
  readonly joining = input(false);

  readonly join = output<void>();

  private readonly now = signal(Date.now());
  private readonly ticker = setInterval(() => this.now.set(Date.now()), 1000);

  protected readonly isMyTurn = computed(() => this.status() === 'awaiting_citizen');

  protected readonly secondsLeft = computed(() => {
    const deadline = this.acceptDeadline();
    if (!deadline) {
      return null;
    }
    return Math.max(0, Math.round((Date.parse(deadline) - this.now()) / 1000));
  });

  protected readonly countdownLabel = computed(() => {
    const secs = this.secondsLeft();
    if (secs === null) {
      return null;
    }
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  });

  protected readonly peopleAheadLabel = computed(() => {
    const n = this.peopleAhead();
    if (n <= 0) {
      return 'Você é o próximo da fila.';
    }
    return n === 1 ? 'Há 1 pessoa à sua frente.' : `Há ${n} pessoas à sua frente.`;
  });

  protected readonly vetsLabel = computed(() => {
    const n = this.availableVets();
    if (n <= 0) {
      return 'Nenhum veterinário disponível no momento.';
    }
    return n === 1 ? '1 veterinário disponível.' : `${n} veterinários disponíveis.`;
  });

  ngOnDestroy(): void {
    clearInterval(this.ticker);
  }
}
