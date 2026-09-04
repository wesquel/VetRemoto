package com.vetremoto.appointment.event;

import java.util.UUID;

/**
 * Publicado pelo {@code QueueCallTimeoutSweeper} quando o cidadao chamado nao
 * entrou dentro do limite e o atendimento foi para {@code no_show}. Consumido
 * por Notificacoes (avisa o tutor que perdeu a chamada).
 */
public record AppointmentCallExpiredEvent(UUID tenantId, UUID appointmentId, UUID petId) {
}
