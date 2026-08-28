package com.vetremoto.identity.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Payload de POST /api/v1/auth/mfa/disable — exige um codigo valido para desligar o proprio MFA. */
public record MfaDisableRequest(

    @NotBlank(message = "Codigo OTP e obrigatorio")
    @Pattern(regexp = "^\\d{6}$", message = "Codigo OTP deve ter 6 digitos")
    String otpCode
) {}
