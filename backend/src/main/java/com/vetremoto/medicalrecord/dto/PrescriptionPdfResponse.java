package com.vetremoto.medicalrecord.dto;

import java.time.OffsetDateTime;

public record PrescriptionPdfResponse(String fileUrl, OffsetDateTime expiresAt) {
}
