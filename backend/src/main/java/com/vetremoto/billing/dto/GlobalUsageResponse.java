package com.vetremoto.billing.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Agregado simplificado de {@code GET /usage/global}: sem series de tendencia/delta
 * percentual (exigiria comparacao com o periodo anterior, fora do escopo desta fase).
 */
public record GlobalUsageResponse(
        long activeTenantsCount,
        long globalActiveLives,
        BigDecimal estimatedMrr,
        List<HistoryEntry> history
) {
    public record HistoryEntry(LocalDate period, int activeLivesCount, int contractedLivesAggregate) {
    }
}
