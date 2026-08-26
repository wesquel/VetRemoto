package com.vetremoto.audit.dto;

import com.vetremoto.audit.domain.AuditLog;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

public record AuditLogDetailResponse(
        UUID id, UUID tenantId, UUID actorId, String actorEmail,
        String action, String resourceType, UUID resourceId, OffsetDateTime createdAt,
        Map<String, Object> before, Map<String, Object> after, String justification, String ipAddress
) {
    public static AuditLogDetailResponse from(AuditLog log, String actorEmail) {
        return new AuditLogDetailResponse(log.getId(), log.getTenantId(), log.getActorId(), actorEmail,
                log.getAction().name(), log.getResourceType(), log.getResourceId(), log.getCreatedAt(),
                log.getBefore(), log.getAfter(), log.getJustification(), log.getIpAddress());
    }
}
