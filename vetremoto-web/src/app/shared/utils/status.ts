/**
 * Rótulo em pt-BR e tom visual (ver `Design System/components/core/Badge.jsx`)
 * por domínio de status — usado pelo `StatusLabelPipe` (texto puro) e pelo
 * `StatusBadge` (pílula colorida). Cada fase que introduz um novo domínio de
 * status (appointment, notification etc.) só precisa acrescentar sua entrada
 * aqui, nos dois mapas.
 */

export type StatusDomain =
  | 'pet'
  | 'appointment'
  | 'triage'
  | 'dsr'
  | 'invoice'
  | 'usage'
  | 'plan'
  | 'veterinarian'
  | 'user'
  | 'tenant';

/** Tons do componente `Badge` do Design System — ver `tokens/colors.css` (`--status-*`). */
export type BadgeTone = 'confirmed' | 'pending' | 'urgent' | 'live' | 'neutral';

const LABELS: Record<StatusDomain, Record<string, string>> = {
  pet: {
    active: 'Ativo',
    inactive: 'Inativo',
  },
  appointment: {
    queued: 'Na fila',
    awaiting_citizen: 'É a sua vez',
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
  usage: {
    open: 'Em aberto',
    closed: 'Fechado',
  },
  plan: {
    available: 'Disponível',
    legacy: 'Legado',
  },
  veterinarian: {
    active: 'Ativo',
    inactive: 'Inativo',
    invited: 'Convidado',
    suspended: 'Suspenso',
  },
  user: {
    active: 'Ativo',
    inactive: 'Inativo',
    invited: 'Convidado',
    suspended: 'Suspenso',
  },
  tenant: {
    onboarding: 'Em implantação',
    active: 'Ativo',
    suspended: 'Suspenso',
    terminated: 'Encerrado',
  },
};

const TONES: Record<StatusDomain, Record<string, BadgeTone>> = {
  pet: {
    active: 'confirmed',
    inactive: 'neutral',
  },
  appointment: {
    queued: 'pending',
    awaiting_citizen: 'live',
    scheduled: 'confirmed',
    in_progress: 'live',
    completed: 'neutral',
    cancelled: 'urgent',
    no_show: 'urgent',
  },
  triage: {
    routine: 'neutral',
    attention: 'pending',
    emergency_redirect: 'urgent',
  },
  dsr: {
    pending: 'pending',
    in_review: 'live',
    completed: 'confirmed',
    rejected: 'urgent',
  },
  invoice: {
    pending: 'pending',
    paid: 'confirmed',
    overdue: 'urgent',
    cancelled: 'neutral',
  },
  usage: {
    open: 'pending',
    closed: 'confirmed',
  },
  plan: {
    available: 'confirmed',
    legacy: 'neutral',
  },
  veterinarian: {
    active: 'confirmed',
    inactive: 'neutral',
    invited: 'pending',
    suspended: 'urgent',
  },
  user: {
    active: 'confirmed',
    inactive: 'neutral',
    invited: 'pending',
    suspended: 'urgent',
  },
  tenant: {
    onboarding: 'pending',
    active: 'confirmed',
    suspended: 'urgent',
    terminated: 'neutral',
  },
};

export function statusLabel(domain: StatusDomain, value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  return LABELS[domain][value] ?? value;
}

export function statusTone(domain: StatusDomain, value: string | null | undefined): BadgeTone {
  if (!value) {
    return 'neutral';
  }
  return TONES[domain][value] ?? 'neutral';
}
