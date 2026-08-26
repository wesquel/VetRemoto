package com.vetremoto.identity.domain;

import com.vetremoto.shared.domain.BaseEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Representa um municipio (tenant) da plataforma VetRemoto.
 * Cada prefeitura que contrata o servico e um tenant isolado.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "tenants")
public class Tenant extends BaseEntity {

    @Column(name = "name", nullable = false)
    private String name;

    /**
     * Identificador amigavel usado em subdominio/URL (ex.: joaopessoa).
     * UNIQUE — usado para resolucao de tenant no login.
     */
    @Column(name = "slug", nullable = false, unique = true)
    private String slug;

    @Column(name = "cnpj")
    private String cnpj;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "status", nullable = false, columnDefinition = "tenant_status")
    private TenantStatus status = TenantStatus.onboarding;

    @Column(name = "manager_name")
    private String managerName;

    @Column(name = "manager_email", columnDefinition = "citext")
    private String managerEmail;

    public enum TenantStatus {
        onboarding, active, suspended, terminated
    }
}
