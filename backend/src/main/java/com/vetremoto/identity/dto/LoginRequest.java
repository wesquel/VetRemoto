package com.vetremoto.identity.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Payload de login (POST /api/v1/auth/login).
 * O tenant e resolvido pelo campo slug, nao pelo JWT (ainda nao ha token neste momento).
 */
public record LoginRequest(

    @NotBlank(message = "E-mail e obrigatorio")
    @Email(message = "E-mail invalido")
    String email,

    @NotBlank(message = "Senha e obrigatoria")
    @Size(min = 8, message = "Senha deve ter ao menos 8 caracteres")
    String password,

    /**
     * Slug do tenant (municipio) para resolucao do contexto.
     * Ex.: "joaopessoa". NULL para staff de escopo global (platform_admin, support).
     */
    String tenantSlug
) {}
