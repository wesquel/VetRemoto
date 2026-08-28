package com.vetremoto.identity.dto;

/** Resposta de POST /api/v1/auth/mfa/setup. */
public record MfaSetupResponse(

    /** Segredo TOTP em base32 — mostrado para digitacao manual caso o app nao leia QR. */
    String secret,

    /** QR code (PNG) como data URI — pronto para {@code <img src="...">} no frontend. */
    String qrCodeDataUri
) {}
