package com.vetremoto.identity.repository;

import com.vetremoto.identity.domain.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface UserRoleRepository extends JpaRepository<UserRole, UUID> {

    /**
     * Codigos de papel do usuario, escopados ao tenant do login (ou concessoes
     * globais, {@code tenant_id IS NULL}, sempre incluidas).
     *
     * <p>Usado pelo {@code AuthService} para popular a claim {@code roles} do JWT.</p>
     */
    @Query("""
            SELECT r.code FROM UserRole ur
            JOIN Role r ON r.id = ur.roleId
            WHERE ur.userId = :userId
              AND (ur.tenantId = :tenantId OR ur.tenantId IS NULL)
            """)
    List<String> findRoleCodesForTenant(@Param("userId") UUID userId, @Param("tenantId") UUID tenantId);

    /**
     * Codigos de papel de um usuario de escopo global (sem tenant no login) —
     * apenas concessoes com {@code tenant_id IS NULL}.
     */
    @Query("""
            SELECT r.code FROM UserRole ur
            JOIN Role r ON r.id = ur.roleId
            WHERE ur.userId = :userId AND ur.tenantId IS NULL
            """)
    List<String> findGlobalRoleCodes(@Param("userId") UUID userId);

    /**
     * Verifica se o usuario possui ao menos uma concessao de escopo global
     * ({@code tenant_id IS NULL}) — usado para a claim {@code is_global_scope}.
     */
    boolean existsByUserIdAndTenantIdIsNull(UUID userId);

    List<UserRole> findByUserId(UUID userId);

    /** Codigos de todos os papeis concedidos a um usuario, independente de escopo — usado em {@code UserAdminResponse}. */
    @Query("""
            SELECT r.code FROM UserRole ur
            JOIN Role r ON r.id = ur.roleId
            WHERE ur.userId = :userId
            """)
    List<String> findRoleCodesForUser(@Param("userId") UUID userId);

    /** Usado por outros modulos (ex.: Notificacoes) para resolver destinatarios por papel. */
    @Query("""
            SELECT ur.userId FROM UserRole ur
            JOIN Role r ON r.id = ur.roleId
            WHERE r.code = :roleCode AND ur.tenantId = :tenantId
            """)
    List<UUID> findUserIdsByRoleCodeAndTenantId(@Param("roleCode") String roleCode, @Param("tenantId") UUID tenantId);
}
