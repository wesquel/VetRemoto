package com.vetremoto.teleconsultation.event;

import java.util.UUID;

/** Publicado quando o veterinario encerra a consulta. Consumido por Notificacoes. */
public record ConsultationEndedEvent(UUID tenantId, UUID appointmentId, UUID petId) {
}
