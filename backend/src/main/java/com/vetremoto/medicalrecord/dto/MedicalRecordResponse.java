package com.vetremoto.medicalrecord.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.vetremoto.medicalrecord.domain.MedicalRecord;

import java.time.OffsetDateTime;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record MedicalRecordResponse(
        UUID id,
        UUID tenantId,
        UUID petId,
        UUID consultationId,
        UUID vetId,
        String queixa,
        String anamnese,
        String avaliacao,
        String diagnostico,
        String conduta,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {

    public static MedicalRecordResponse from(MedicalRecord r) {
        return new MedicalRecordResponse(
                r.getId(), r.getTenantId(), r.getPetId(), r.getConsultationId(), r.getVetId(),
                r.getQueixa(), r.getAnamnese(), r.getAvaliacao(), r.getDiagnostico(), r.getConduta(),
                r.getCreatedAt(), r.getUpdatedAt());
    }
}
