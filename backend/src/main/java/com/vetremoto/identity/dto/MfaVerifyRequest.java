package com.vetremoto.identity.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Payload de verificacao de MFA (POST /api/v1/auth/mfa/verify). */
public record MfaVerifyRequest(

    @NotBlank(message = "ID do desafio MFA e obrigatorio")
    String mfaChallengeId,

    @NotBlank(message = "Codigo OTP e obrigatorio")
    @Pattern(regexp = "^\\d{6}$", message = "Codigo OTP deve ter 6 digitos")
    String otpCode
) {}
