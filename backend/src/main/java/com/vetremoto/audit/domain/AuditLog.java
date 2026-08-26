package com.vetremoto.audit.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

/**
 * Log imutavel de auditoria. Append-only por design — nunca ha UPDATE/DELETE
 * (o proprio {@code app_user} tem essas permissoes revogadas no banco, ver V10).
 *
 * <p>Nunca inserida diretamente pelo request thread — sempre via {@code AuditService},
 * ouvindo um {@code AuditEvent} publicado apos o COMMIT da transacao de negocio
 * (ver {@code @TransactionalEventListener(phase = AFTER_COMMIT)}).</p>
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@IdClass(AuditLogId.class)
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @Column(name = "id", updatable = false, nullable = false, columnDefinition = "uuid")
    private UUID id;

    @Id
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    /** NULL = evento de escopo global (ex.: acao do platform_admin sem tenant especifico). */
    @Column(name = "tenant_id")
    private UUID tenantId;

    @Column(name = "actor_id", nullable = false)
    private UUID actorId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "action", nullable = false, columnDefinition = "audit_action")
    private AuditAction action;

    @Column(name = "resource_type", nullable = false)
    private String resourceType;

    @Column(name = "resource_id", nullable = false)
    private UUID resourceId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "before", columnDefinition = "jsonb")
    private Map<String, Object> before;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "after", columnDefinition = "jsonb")
    private Map<String, Object> after;

    /** Obrigatorio (CHECK no banco) quando {@code action} e {@code hard_delete} ou {@code break_glass}. */
    @Column(name = "justification")
    private String justification;

    @JdbcTypeCode(SqlTypes.INET)
    @Column(name = "ip_address", columnDefinition = "inet")
    private String ipAddress;
}
