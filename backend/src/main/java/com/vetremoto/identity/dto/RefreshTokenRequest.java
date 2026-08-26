package com.vetremoto.identity.dto;

import jakarta.validation.constraints.NotBlank;

/** Payload de renovacao de token (POST /api/v1/auth/refresh). */
public record RefreshTokenRequest(

    @NotBlank(message = "Refresh token e obrigatorio")
    String refreshToken
) {}
