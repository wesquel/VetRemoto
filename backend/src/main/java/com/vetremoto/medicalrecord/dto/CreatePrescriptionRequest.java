package com.vetremoto.medicalrecord.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreatePrescriptionRequest(
        @NotEmpty @Valid List<PrescriptionItemInput> items,
        @Size(max = 2000) String notes
) {
}
