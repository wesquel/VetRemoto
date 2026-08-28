package com.vetremoto.identity.dto;

/** Uma linha da matriz de permissoes de um papel — parte de {@link RolePermissionsResponse}. */
public record PermissionMatrixEntry(
        String code,
        String description,
        boolean canRead,
        boolean canWrite,
        boolean canDelete,
        boolean canExport
) {
}
