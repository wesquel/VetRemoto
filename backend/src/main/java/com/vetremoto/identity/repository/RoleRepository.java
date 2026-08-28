package com.vetremoto.identity.repository;

import com.vetremoto.identity.domain.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RoleRepository extends JpaRepository<Role, UUID> {

    Optional<Role> findByCode(String code);

    /** Matriz de permissoes de um papel — {@code role_permissions x permissions}, dado de referencia global. */
    @Query(value = """
            SELECT p.code AS code, p.description AS description,
                   rp.can_read AS canRead, rp.can_write AS canWrite,
                   rp.can_delete AS canDelete, rp.can_export AS canExport
            FROM role_permissions rp
            JOIN permissions p ON p.id = rp.permission_id
            WHERE rp.role_id = :roleId
            ORDER BY p.code
            """, nativeQuery = true)
    List<PermissionMatrixRow> findPermissionMatrix(@Param("roleId") UUID roleId);
}
