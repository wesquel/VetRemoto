package com.vetremoto.billing.dto;

import com.vetremoto.billing.domain.Contract;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record ContractResponse(
        UUID id, UUID tenantId, UUID planId, int contractedLives,
        LocalDate startDate, LocalDate endDate, boolean isCurrent, OffsetDateTime createdAt
) {
    public static ContractResponse from(Contract c) {
        return new ContractResponse(c.getId(), c.getTenantId(), c.getPlanId(), c.getContractedLives(),
                c.getStartDate(), c.getEndDate(), c.isCurrent(), c.getCreatedAt());
    }
}
