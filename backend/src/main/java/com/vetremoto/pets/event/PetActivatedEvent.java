package com.vetremoto.pets.event;

import java.util.UUID;

/**
 * Publicado ao criar um pet. Consumido pelo modulo de billing para registrar
 * uma "vida ativa" em {@code usage_events} (ver roadmap 4A/4D).
 */
public record PetActivatedEvent(UUID tenantId, UUID petId) {
}
