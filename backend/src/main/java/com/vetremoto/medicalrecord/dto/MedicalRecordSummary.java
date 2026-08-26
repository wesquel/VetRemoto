package com.vetremoto.medicalrecord.dto;

import com.vetremoto.medicalrecord.domain.MedicalRecord;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Card da timeline do historico do pet — {@code GET /pets/{id}/medical-records}. */
public record MedicalRecordSummary(
        UUID id,
        UUID vetId,
        String queixa,
        String condutaResumo,
        OffsetDateTime createdAt
) {

    private static final int RESUMO_MAX_LENGTH = 140;

    public static MedicalRecordSummary from(MedicalRecord r) {
        return new MedicalRecordSummary(r.getId(), r.getVetId(), r.getQueixa(),
                truncate(r.getConduta()), r.getCreatedAt());
    }

    private static String truncate(String text) {
        if (text == null) {
            return null;
        }
        return text.length() <= RESUMO_MAX_LENGTH ? text : text.substring(0, RESUMO_MAX_LENGTH) + "...";
    }
}
