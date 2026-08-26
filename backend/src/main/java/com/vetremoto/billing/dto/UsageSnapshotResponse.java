package com.vetremoto.billing.dto;

import com.vetremoto.billing.domain.UsageSnapshotMonthly;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record UsageSnapshotResponse(
        UUID tenantId, LocalDate period, int activeLivesCount, int contractedLives,
        BigDecimal amountDue, String status, OffsetDateTime closedAt
) {
    public static UsageSnapshotResponse from(UsageSnapshotMonthly s) {
        return new UsageSnapshotResponse(s.getTenantId(), s.getPeriod(), s.getActiveLivesCount(),
                s.getContractedLives(), s.getAmountDue(), s.getStatus().name(), s.getClosedAt());
    }
}
