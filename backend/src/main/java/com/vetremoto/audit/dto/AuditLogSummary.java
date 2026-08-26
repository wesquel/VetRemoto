package com.vetremoto.audit.dto;

import com.vetremoto.audit.domain.AuditLog;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AuditLogSummary(
        UUID id, UUID tenantId, UUID actorId, String actorEmail,
        String action, String resourceType, UUID resourceId, OffsetDateTime createdAt
) {
    public static AuditLogSummary from(AuditLog log, String actorEmail) {
        return new AuditLogSummary(log.getId(), log.getTenantId(), log.getActorId(), actorEmail,
                log.getAction().name(), log.getResourceType(), log.getResourceId(), log.getCreatedAt());
    }
}
