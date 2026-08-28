package com.vetremoto.audit.domain;

import com.vetremoto.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Rastreamento de uma exportacao assincrona de auditoria — {@code status}
 * evolui {@code pending -> processing -> ready|failed} via
 * {@link com.vetremoto.audit.service.AuditExportWorker}, rodando fora da
 * thread da requisicao original.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "audit_exports")
public class AuditExport extends BaseEntity {

    /** NULL = exportacao cross-tenant (so platform_admin/auditor de escopo global). */
    @Column(name = "tenant_id")
    private UUID tenantId;

    @Column(name = "requested_by", nullable = false)
    private UUID requestedBy;

    /** {@code pending|processing|ready|failed} — VARCHAR+CHECK, nao enum nativo (workflow). */
    @Column(name = "status", nullable = false)
    private String status;

    @Column(name = "file_url")
    private String fileUrl;

    @Column(name = "error_message")
    private String errorMessage;

    @Column(name = "completed_at")
    private OffsetDateTime completedAt;

    @Column(name = "expires_at")
    private OffsetDateTime expiresAt;
}
