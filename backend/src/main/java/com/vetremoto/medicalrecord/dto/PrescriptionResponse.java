package com.vetremoto.medicalrecord.dto;

import com.vetremoto.medicalrecord.domain.Prescription;
import com.vetremoto.medicalrecord.domain.PrescriptionItem;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record PrescriptionResponse(
        UUID id,
        UUID medicalRecordId,
        UUID issuedBy,
        List<PrescriptionItemResponse> items,
        String notes,
        String pdfStatus,
        OffsetDateTime createdAt
) {

    /** {@code pdf_status} nao existe como coluna — derivado de {@code pdf_file_id}. */
    public static PrescriptionResponse from(Prescription p) {
        String pdfStatus = p.getPdfFileId() != null ? "ready" : "pending";
        List<PrescriptionItemResponse> items = p.getItems().stream()
                .map(PrescriptionItemResponse::from)
                .toList();
        return new PrescriptionResponse(p.getId(), p.getMedicalRecordId(), p.getIssuedBy(),
                items, p.getNotes(), pdfStatus, p.getCreatedAt());
    }

    public record PrescriptionItemResponse(
            UUID id, String medication, String dosage, String frequency, String duration, int sortOrder) {

        public static PrescriptionItemResponse from(PrescriptionItem item) {
            return new PrescriptionItemResponse(item.getId(), item.getMedication(), item.getDosage(),
                    item.getFrequency(), item.getDuration(), item.getSortOrder());
        }
    }
}
