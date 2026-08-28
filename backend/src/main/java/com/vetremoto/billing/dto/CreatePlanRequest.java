package com.vetremoto.billing.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record CreatePlanRequest(
        @NotBlank @Size(max = 60) String name,
        @NotNull @Min(0) Integer minLives,
        Integer maxLives,
        @Min(1) Integer maxLivesPerTutor,
        @NotNull @PositiveOrZero BigDecimal basePrice,
        @Size(max = 500) String internalNotes
) {
}
