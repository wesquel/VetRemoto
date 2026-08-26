package com.vetremoto.medicalrecord.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record CreatePrescriptionRequest(
        @NotEmpty @Valid List<PrescriptionItemInput> items
) {
}
