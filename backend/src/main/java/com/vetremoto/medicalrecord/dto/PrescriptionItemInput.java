package com.vetremoto.medicalrecord.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PrescriptionItemInput(
        @NotBlank @Size(max = 200) String medication,
        @Size(max = 100) String dosage,
        @Size(max = 100) String frequency,
        @Size(max = 100) String duration
) {
}
