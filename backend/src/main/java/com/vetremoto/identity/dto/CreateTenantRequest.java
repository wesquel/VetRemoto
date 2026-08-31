package com.vetremoto.identity.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateTenantRequest(
        @NotBlank @Size(max = 120) String name,
        /** Usado em subdominio/URL e na resolucao de login — minusculas/numeros/hifen, imutavel apos a criacao. */
        @NotBlank @Size(max = 60) @Pattern(regexp = "^[a-z0-9-]+$", message = "Use apenas letras minusculas, numeros e hifen.")
        String slug,
        @Size(max = 20) String cnpj,
        @Size(max = 120) String managerName,
        @Email @Size(max = 160) String managerEmail
) {
}
