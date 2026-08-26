package com.vetremoto.identity.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/** Perfil do usuario autenticado (GET /api/v1/auth/me). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record UserProfileDto(
    UUID id,
    String fullName,
    String email,
    UUID tenantId,
    String tenantSlug,
    List<String> roles,
    boolean mfaEnabled,
    OffsetDateTime lastLoginAt
) {}
