package com.vetremoto.billing.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record CreateConsumptionReportRequest(@NotNull LocalDate period) {
}
