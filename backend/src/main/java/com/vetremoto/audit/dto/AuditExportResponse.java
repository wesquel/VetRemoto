package com.vetremoto.audit.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.vetremoto.audit.domain.AuditExport;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Status de uma exportacao assincrona — {@code status} evolui
 * {@code pending -> processing -> ready|failed}. {@code fileUrl} so vem
 * preenchida quando {@code ready}; {@code errorMessage} so quando {@code failed}.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record AuditExportResponse(UUID id, String status, String fileUrl, String errorMessage, OffsetDateTime expiresAt) {

    public static AuditExportResponse from(AuditExport export) {
        return new AuditExportResponse(
                export.getId(), export.getStatus(), export.getFileUrl(),
                export.getErrorMessage(), export.getExpiresAt());
    }
}
