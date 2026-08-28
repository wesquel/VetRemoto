package com.vetremoto.identity.dto;

import jakarta.validation.constraints.NotBlank;

/** Payload de POST /api/v1/users/{id}/roles — concede um papel adicional ao usuario. */
public record GrantRoleRequest(

        @NotBlank(message = "Papel e obrigatorio")
        String roleCode
) {
}
