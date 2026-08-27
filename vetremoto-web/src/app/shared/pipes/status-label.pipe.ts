import { Pipe, PipeTransform } from '@angular/core';

/**
 * Traduz valores de status (enums em inglês do backend) para rótulos em
 * pt-BR, por domínio. Cada fase que introduz um novo domínio de status
 * (appointment, notification etc.) só precisa acrescentar sua entrada aqui.
 */
const LABELS = {
  pet: {
    active: 'Ativo',
    inactive: 'Inativo',
  },
  appointment: {
    queued: 'Na fila',
    scheduled: 'Agendado',
    in_progress: 'Em atendimento',
    completed: 'Concluído',
    cancelled: 'Cancelado',
    no_show: 'Não compareceu',
  },
  triage: {
    routine: 'Rotina',
    attention: 'Atenção',
    emergency_redirect: 'Emergência',
  },
  dsr: {
    pending: 'Pendente',
    in_review: 'Em análise',
    completed: 'Concluída',
    rejected: 'Rejeitada',
  },
  invoice: {
    pending: 'Pendente',
    paid: 'Paga',
    overdue: 'Vencida',
    cancelled: 'Cancelada',
  },
} as const;

type StatusDomain = keyof typeof LABELS;

@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(value: string | null | undefined, domain: StatusDomain): string {
    if (!value) {
      return '—';
    }
    const domainLabels: Record<string, string> = LABELS[domain];
    return domainLabels[value] ?? value;
  }
}
