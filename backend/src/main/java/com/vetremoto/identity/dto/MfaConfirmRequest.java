package com.vetremoto.identity.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Payload de POST /api/v1/auth/mfa/confirm — confirma a ativacao com o primeiro codigo valido. */
public record MfaConfirmRequest(

    @NotBlank(message = "Codigo OTP e obrigatorio")
    @Pattern(regexp = "^\\d{6}$", message = "Codigo OTP deve ter 6 digitos")
    String otpCode
) {}
