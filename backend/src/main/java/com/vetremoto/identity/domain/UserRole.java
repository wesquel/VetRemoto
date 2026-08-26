package com.vetremoto.identity.domain;

import com.vetremoto.shared.domain.CreatedAtEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

/**
 * Concessao de um papel a um usuario, com escopo opcional de tenant/unidade.
 *
 * <p>{@code tenant_id = NULL} significa concessao de escopo GLOBAL (staff da
 * plataforma). Sem {@code updated_at} — uma concessao nao e editada, apenas
 * criada (INSERT) ou revogada (DELETE).</p>
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "user_roles")
public class UserRole extends CreatedAtEntity {

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "role_id", nullable = false)
    private UUID roleId;

    /** NULL = concessao de escopo global (platform_admin, auditor global, etc.). */
    @Column(name = "tenant_id")
    private UUID tenantId;

    @Column(name = "unit_id")
    private UUID unitId;

    @Column(name = "granted_by")
    private UUID grantedBy;
}
