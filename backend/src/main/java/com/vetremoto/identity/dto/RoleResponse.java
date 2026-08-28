package com.vetremoto.identity.dto;

import com.vetremoto.identity.domain.Role;

import java.util.UUID;

/** Item do catalogo de papeis — GET /api/v1/roles. */
public record RoleResponse(UUID id, String code, String description) {

    public static RoleResponse from(Role role) {
        return new RoleResponse(role.getId(), role.getCode(), role.getDescription());
    }
}
