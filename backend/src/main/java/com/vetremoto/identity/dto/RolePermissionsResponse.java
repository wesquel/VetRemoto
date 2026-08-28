package com.vetremoto.identity.dto;

import java.util.List;

/** Resposta de GET /api/v1/roles/{id}/permissions. */
public record RolePermissionsResponse(String roleCode, List<PermissionMatrixEntry> permissions) {
}
