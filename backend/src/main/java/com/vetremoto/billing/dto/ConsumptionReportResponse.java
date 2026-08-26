package com.vetremoto.billing.dto;

import com.vetremoto.billing.domain.ConsumptionReport;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record ConsumptionReportResponse(
        UUID id, UUID batchId, LocalDate period, String sentToEmail, String status, OffsetDateTime createdAt
) {
    public static ConsumptionReportResponse from(ConsumptionReport r) {
        return new ConsumptionReportResponse(r.getId(), r.getBatchId(), r.getPeriod(),
                r.getSentToEmail(), r.getStatus().name(), r.getCreatedAt());
    }
}
