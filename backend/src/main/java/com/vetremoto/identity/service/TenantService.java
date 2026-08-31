package com.vetremoto.identity.service;

import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.dto.CreateTenantRequest;
import com.vetremoto.identity.dto.UpdateTenantRequest;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.shared.exception.ConflictException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * CRUD de municipio (tenant) — cadastro/edicao pelo {@code platform_admin}.
 * {@code tenants} nao tem RLS (e a tabela que DEFINE os tenants, nao dado
 * tenant-scoped), diferente de todo o resto do sistema.
 */
@Service
@RequiredArgsConstructor
public class TenantService {

    private final TenantRepository tenantRepository;

    @Transactional
    public Tenant create(CreateTenantRequest request) {
        if (tenantRepository.existsBySlug(request.slug())) {
            throw new ConflictException("Ja existe um municipio com o slug '%s'.".formatted(request.slug()));
        }

        Tenant tenant = new Tenant();
        tenant.setName(request.name());
        tenant.setSlug(request.slug());
        tenant.setCnpj(request.cnpj());
        tenant.setManagerName(request.managerName());
        tenant.setManagerEmail(request.managerEmail());
        return tenantRepository.save(tenant);
    }

    @Transactional
    public Tenant update(UUID id, UpdateTenantRequest request) {
        Tenant tenant = getById(id);

        if (request.name() != null) tenant.setName(request.name());
        if (request.cnpj() != null) tenant.setCnpj(request.cnpj());
        if (request.status() != null) tenant.setStatus(request.status());
        if (request.managerName() != null) tenant.setManagerName(request.managerName());
        if (request.managerEmail() != null) tenant.setManagerEmail(request.managerEmail());

        return tenantRepository.save(tenant);
    }

    @Transactional(readOnly = true)
    public Tenant getById(UUID id) {
        return tenantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tenant", id));
    }
}
