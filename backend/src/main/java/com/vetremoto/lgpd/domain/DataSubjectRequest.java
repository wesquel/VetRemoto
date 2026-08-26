package com.vetremoto.lgpd.domain;

import com.vetremoto.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Solicitacao de exercicio de direitos LGPD. Uma {@code elimination} aprovada
 * (status -&gt; completed) e o gatilho de negocio para um evento de auditoria
 * {@code hard_delete} — a exclusao fisica de dados em si depende de uma procedure
 * privilegiada ainda nao especificada em nenhum artefato do projeto (fora de
 * escopo desta fase; ver plano).
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "data_subject_requests")
public class DataSubjectRequest extends BaseEntity {

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "request_type", nullable = false, columnDefinition = "dsr_request_type")
    private DsrRequestType requestType;

    /** VARCHAR+CHECK: {@code pending|in_review|completed|rejected}. */
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private DsrStatus status = DsrStatus.pending;

    @Column(name = "sla_due_at")
    private OffsetDateTime slaDueAt;

    @Column(name = "resolved_at")
    private OffsetDateTime resolvedAt;

    @Column(name = "resolved_by")
    private UUID resolvedBy;

    public enum DsrStatus { pending, in_review, completed, rejected }
}
