package com.vetremoto.audit.event;

import com.vetremoto.audit.domain.AuditAction;

import java.util.Map;
import java.util.UUID;

/**
 * Evento de auditoria publicado por qualquer dominio dentro de um metodo
 * {@code @Transactional}. Nunca escreve em {@code audit_logs} diretamente —
 * o {@code AuditService} consome este evento apos o COMMIT da transacao de origem.
 */
public record AuditEvent(
        UUID actorId,
        UUID tenantId,
        AuditAction action,
        String resourceType,
        UUID resourceId,
        Map<String, Object> before,
        Map<String, Object> after,
        String justification,
        String ipAddress
) {

    public static AuditEvent of(UUID actorId, UUID tenantId, AuditAction action, String resourceType, UUID resourceId) {
        return new AuditEvent(actorId, tenantId, action, resourceType, resourceId, null, null, null, null);
    }
}
