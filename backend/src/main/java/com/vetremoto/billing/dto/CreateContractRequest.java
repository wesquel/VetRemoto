package com.vetremoto.billing.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.UUID;

public record CreateContractRequest(
        @NotNull UUID planId,
        @NotNull @Min(1) Integer contractedLives,
        @NotNull LocalDate startDate
) {
}
