package com.vetremoto.billing.dto;

import com.vetremoto.billing.domain.PlanVisibility;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record UpdatePlanRequest(
        Integer maxLives,
        @PositiveOrZero BigDecimal basePrice,
        PlanVisibility visibility,
        @Size(max = 500) String internalNotes
) {
}
