package com.vetremoto.identity.dto;

import com.vetremoto.identity.domain.Tenant;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Visao completa de um municipio — criar/editar/detalhar (distinto de {@link TenantSummaryResponse}, usado só pro seletor de billing). */
public record TenantResponse(
        UUID id, String name, String slug, String cnpj, Tenant.TenantStatus status,
        String managerName, String managerEmail, OffsetDateTime createdAt
) {

    public static TenantResponse from(Tenant tenant) {
        return new TenantResponse(
                tenant.getId(), tenant.getName(), tenant.getSlug(), tenant.getCnpj(), tenant.getStatus(),
                tenant.getManagerName(), tenant.getManagerEmail(), tenant.getCreatedAt());
    }
}
