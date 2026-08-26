package com.vetremoto.pets.event;

import java.util.UUID;

/** Publicado ao inativar (soft-delete) um pet. Consumido pelo modulo de billing. */
public record PetDeactivatedEvent(UUID tenantId, UUID petId) {
}
