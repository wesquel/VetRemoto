package com.vetremoto.identity.repository;

import com.vetremoto.identity.domain.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    /** Usuarios de um tenant especifico — usado por {@code GET /users}. */
    Page<User> findByTenantId(UUID tenantId, Pageable pageable);

    /** Usuarios de escopo global (staff da plataforma) — {@code tenant_id IS NULL}. */
    Page<User> findByTenantIdIsNull(Pageable pageable);

    /**
     * Busca usuario por e-mail dentro de um tenant especifico.
     * Usado no fluxo de login para autenticacao local (JWT proprio MVP).
     */
    Optional<User> findByEmailIgnoreCaseAndTenantId(String email, UUID tenantId);

    /**
     * Busca usuario de escopo global (platform_admin, support) pelo e-mail.
     * Esses usuarios tem tenant_id = NULL.
     */
    @Query("SELECT u FROM User u WHERE LOWER(u.email) = LOWER(:email) AND u.tenantId IS NULL")
    Optional<User> findGlobalUserByEmail(String email);

    /**
     * Busca usuario em qualquer escopo pelo e-mail (usado em validacoes de unicidade).
     */
    boolean existsByEmailIgnoreCaseAndTenantId(String email, UUID tenantId);

    /**
     * Atualiza o timestamp do ultimo login.
     * Chamado pelo AuthService apos autenticacao bem-sucedida.
     */
    @Modifying
    @Query("UPDATE User u SET u.lastLoginAt = :loginAt WHERE u.id = :userId")
    void updateLastLoginAt(UUID userId, OffsetDateTime loginAt);
}
