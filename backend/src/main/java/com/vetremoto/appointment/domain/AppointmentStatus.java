package com.vetremoto.appointment.domain;

/**
 * VARCHAR+CHECK (nao ENUM nativo) — maquina de estados operacional, com risco
 * real de ganhar novos estados intermediarios no futuro.
 *
 * <p>Transicoes validas: {@code queued -> scheduled -> in_progress -> (completed | cancelled | no_show)}
 * — ver {@link AppointmentStatusTransition}.</p>
 */
public enum AppointmentStatus {
    queued, scheduled, in_progress, completed, cancelled, no_show
}
