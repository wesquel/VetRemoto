package com.vetremoto.billing.dto;

import com.vetremoto.billing.domain.Plan;
import com.vetremoto.billing.domain.PlanVisibility;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record PlanResponse(
        UUID id, String name, int minLives, Integer maxLives, Integer maxLivesPerTutor, BigDecimal basePrice,
        PlanVisibility visibility, String internalNotes, OffsetDateTime createdAt
) {
    public static PlanResponse from(Plan p) {
        return new PlanResponse(p.getId(), p.getName(), p.getMinLives(), p.getMaxLives(), p.getMaxLivesPerTutor(),
                p.getBasePrice(), p.getVisibility(), p.getInternalNotes(), p.getCreatedAt());
    }
}
