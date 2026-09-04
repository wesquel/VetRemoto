package com.vetremoto.appointment.event;

import java.util.UUID;

/**
 * Publicado quando o veterinario chama o proximo da fila ("Chamar proximo") e o
 * atendimento entra em {@code awaiting_citizen}. Consumido por Notificacoes
 * (avisa o tutor que chegou a vez dele).
 */
public record AppointmentCalledEvent(UUID tenantId, UUID appointmentId, UUID petId, UUID vetId) {
}
