package com.vetremoto.medicalrecord.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record CreateMedicalRecordRequest(
        @NotNull UUID consultationId,
        @Size(max = 2000) String queixa,
        @Size(max = 4000) String anamnese,
        @Size(max = 4000) String avaliacao,
        @Size(max = 2000) String diagnostico,
        @Size(max = 4000) String conduta
) {
}
