package com.vetremoto.appointment.domain;

/**
 * VARCHAR+CHECK (nao ENUM nativo) — maquina de estados operacional, com risco
 * real de ganhar novos estados intermediarios no futuro.
 *
 * <p>Transicoes validas: {@code queued -> (awaiting_citizen | scheduled) -> in_progress -> (completed | cancelled | no_show)}
 * — ver {@link AppointmentStatusTransition}.</p>
 *
 * <p>{@code awaiting_citizen}: o veterinario chamou o proximo da fila; a sala so
 * nasce quando o cidadao entra. Se ele nao entrar dentro do limite (60s,
 * {@code vetremoto.queue.call-timeout-seconds}), o {@code QueueCallTimeoutSweeper}
 * move para {@code no_show}.</p>
 */
public enum AppointmentStatus {
    queued, awaiting_citizen, scheduled, in_progress, completed, cancelled, no_show
}
