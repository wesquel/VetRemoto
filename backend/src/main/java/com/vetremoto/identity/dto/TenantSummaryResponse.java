package com.vetremoto.identity.dto;

import com.vetremoto.identity.domain.Tenant;

import java.util.UUID;

/**
 * Listagem só-leitura de municípios pro {@code platform_admin} escolher qual
 * gerenciar (contratos/faturas/uso) — não é o CRUD de tenant que o roadmap
 * explicitamente pede pra não construir ainda, só o suficiente pra alimentar
 * um seletor na UI.
 */
public record TenantSummaryResponse(UUID id, String name, String slug, Tenant.TenantStatus status) {

    public static TenantSummaryResponse from(Tenant tenant) {
        return new TenantSummaryResponse(tenant.getId(), tenant.getName(), tenant.getSlug(), tenant.getStatus());
    }
}
