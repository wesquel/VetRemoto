package com.vetremoto.audit.dto;

import com.vetremoto.audit.domain.AuditAction;

import java.time.OffsetDateTime;
import java.util.UUID;

public record CreateAuditExportRequest(
        UUID tenantId, UUID actorId, AuditAction action, String resourceType,
        OffsetDateTime dateFrom, OffsetDateTime dateTo, String format
) {
}
