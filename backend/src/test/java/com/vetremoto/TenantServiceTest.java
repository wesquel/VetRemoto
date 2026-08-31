package com.vetremoto;

import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.dto.CreateTenantRequest;
import com.vetremoto.identity.dto.UpdateTenantRequest;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.service.TenantService;
import com.vetremoto.shared.exception.ConflictException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Testes de integracao (Postgres real) do {@link TenantService} — CRUD de
 * municipio, incluindo a checagem de slug duplicado (equivalente app-side do
 * {@code uq_tenants_slug}) e a regra de {@code slug} imutavel (nem parte de
 * {@link UpdateTenantRequest}).
 */
class TenantServiceTest extends AbstractIntegrationTest {

    @Autowired
    private TenantService tenantService;

    @Autowired
    private TenantRepository tenantRepository;

    @Test
    void create_withNewSlug_succeeds() {
        Tenant tenant = tenantService.create(newTenantRequest("Prefeitura de Recife", "recife-" + UUID.randomUUID()));

        assertThat(tenant.getId()).isNotNull();
        assertThat(tenant.getName()).isEqualTo("Prefeitura de Recife");
        assertThat(tenant.getStatus()).isEqualTo(Tenant.TenantStatus.onboarding);
    }

    @Test
    void create_withDuplicateSlug_throwsConflictException() {
        String slug = "duplicado-" + UUID.randomUUID();
        tenantService.create(newTenantRequest("Primeiro Municipio", slug));

        assertThatThrownBy(() -> tenantService.create(newTenantRequest("Segundo Municipio", slug)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void update_status_isApplied() {
        Tenant tenant = tenantService.create(newTenantRequest("Municipio Teste", "teste-" + UUID.randomUUID()));

        Tenant updated = tenantService.update(tenant.getId(),
                new UpdateTenantRequest(null, null, Tenant.TenantStatus.active, null, null));

        assertThat(updated.getStatus()).isEqualTo(Tenant.TenantStatus.active);
        // Campos nao enviados permanecem inalterados.
        assertThat(updated.getName()).isEqualTo("Municipio Teste");
    }

    @Test
    void update_managerNameAndEmail_areApplied() {
        Tenant tenant = tenantService.create(newTenantRequest("Municipio Teste", "teste-" + UUID.randomUUID()));

        Tenant updated = tenantService.update(tenant.getId(),
                new UpdateTenantRequest(null, null, null, "Gestor Municipal", "gestor@prefeitura.gov.br"));

        assertThat(updated.getManagerName()).isEqualTo("Gestor Municipal");
        assertThat(updated.getManagerEmail()).isEqualTo("gestor@prefeitura.gov.br");
    }

    @Test
    void update_doesNotChangeSlug_notPartOfRequest() {
        String slug = "imutavel-" + UUID.randomUUID();
        Tenant tenant = tenantService.create(newTenantRequest("Municipio Teste", slug));

        tenantService.update(tenant.getId(), new UpdateTenantRequest("Novo Nome", null, null, null, null));

        Tenant reloaded = tenantRepository.findById(tenant.getId()).orElseThrow();
        assertThat(reloaded.getSlug()).isEqualTo(slug);
        assertThat(reloaded.getName()).isEqualTo("Novo Nome");
    }

    @Test
    void update_unknownId_throwsResourceNotFoundException() {
        assertThatThrownBy(() -> tenantService.update(UUID.randomUUID(),
                new UpdateTenantRequest("Nome", null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void getById_unknownId_throwsResourceNotFoundException() {
        assertThatThrownBy(() -> tenantService.getById(UUID.randomUUID()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private CreateTenantRequest newTenantRequest(String name, String slug) {
        return new CreateTenantRequest(name, slug, null, null, null);
    }
}
