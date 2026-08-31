package com.vetremoto.identity.dto;

import com.vetremoto.identity.domain.Tenant;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

/** {@code slug} nao entra aqui de proposito — usado na resolucao de login, imutavel apos a criacao. */
public record UpdateTenantRequest(
        @Size(max = 120) String name,
        @Size(max = 20) String cnpj,
        Tenant.TenantStatus status,
        @Size(max = 120) String managerName,
        @Email @Size(max = 160) String managerEmail
) {
}
