package com.vetremoto.medicalrecord.dto;

import jakarta.validation.constraints.Size;

/** Auto-save incremental — todos os campos opcionais. */
public record UpdateMedicalRecordRequest(
        @Size(max = 2000) String queixa,
        @Size(max = 4000) String anamnese,
        @Size(max = 4000) String avaliacao,
        @Size(max = 2000) String diagnostico,
        @Size(max = 4000) String conduta
) {
}
