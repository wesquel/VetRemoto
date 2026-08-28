package com.vetremoto.billing.dto;

import com.vetremoto.billing.domain.PlanVisibility;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record UpdatePlanRequest(
        Integer maxLives,
        @Min(1) Integer maxLivesPerTutor,
        @PositiveOrZero BigDecimal basePrice,
        PlanVisibility visibility,
        @Size(max = 500) String internalNotes
) {
}
