package com.vetremoto.identity.domain;

import com.vetremoto.shared.domain.BaseEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Identidade de qualquer ator humano do sistema:
 * cidadao, veterinario, staff municipal, equipe da plataforma.
 *
 * <p>{@code tenant_id} e NULL apenas para staff de escopo global
 * (platform_admin, support, auditor global).</p>
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "users")
public class User extends BaseEntity {

    @Column(name = "tenant_id")
    private UUID tenantId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tenant_id", insertable = false, updatable = false)
    private Tenant tenant;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    /**
     * E-mail do usuario — CITEXT no banco (case-insensitive).
     * UNIQUE por (tenant_id, email).
     */
    @Column(name = "email", nullable = false, columnDefinition = "citext")
    private String email;

    @Column(name = "phone")
    private String phone;

    /**
     * Hash BCrypt da senha local.
     * NULL quando o usuario autentica via IdP externo (Cognito V2/V3).
     */
    @Column(name = "password_hash")
    private String passwordHash;

    /**
     * Subject do IdP externo (Cognito sub, etc.).
     * NULL no MVP — preenchido na migracao para Cognito (V2/V3).
     */
    @Column(name = "external_idp_subject")
    private String externalIdpSubject;

    @Column(name = "mfa_enabled", nullable = false)
    private boolean mfaEnabled = false;

    /** Segredo TOTP (base32). Gravado em /auth/mfa/setup, mantido apos confirmacao. */
    @Column(name = "mfa_secret")
    private String mfaSecret;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "status", nullable = false, columnDefinition = "user_status")
    private UserStatus status = UserStatus.invited;

    @Column(name = "last_login_at")
    private OffsetDateTime lastLoginAt;

    public enum UserStatus {
        active, inactive, invited, suspended
    }
}
