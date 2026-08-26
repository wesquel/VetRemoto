package com.vetremoto.billing.event;

import java.util.UUID;

/** Publicado quando o uso do tenant atinge 80%/100% das vidas contratadas. Consumido por Notificacoes (4E). */
public record BillingLimitAlertEvent(UUID tenantId, int activeLives, int contractedLives, int percentReached) {
}
