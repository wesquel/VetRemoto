package com.vetremoto.audit.domain;

import java.io.Serializable;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;

/**
 * Chave composta de {@link AuditLog}: {@code (id, created_at)}.
 *
 * <p>{@code audit_logs} e particionada por {@code created_at} (RANGE) — o Postgres exige
 * que toda PK/UNIQUE de uma tabela particionada inclua a coluna de particionamento,
 * por isso a PK nao e um {@code id} isolado como nas demais entidades do sistema.</p>
 */
public class AuditLogId implements Serializable {

    private UUID id;
    private OffsetDateTime createdAt;

    public AuditLogId() {
    }

    public AuditLogId(UUID id, OffsetDateTime createdAt) {
        this.id = id;
        this.createdAt = createdAt;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof AuditLogId that)) return false;
        return Objects.equals(id, that.id) && Objects.equals(createdAt, that.createdAt);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, createdAt);
    }
}
