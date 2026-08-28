package com.vetremoto.appointment.event;

import java.util.UUID;

/** Publicado quando um veterinario assume um atendimento da fila. Consumido por Notificacoes. */
public record AppointmentClaimedEvent(UUID tenantId, UUID appointmentId, UUID petId, UUID vetId) {
}
