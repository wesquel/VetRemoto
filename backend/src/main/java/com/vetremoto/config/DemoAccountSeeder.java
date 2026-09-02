package com.vetremoto.config;

import com.vetremoto.appointment.domain.AvailabilityStatus;
import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.appointment.repository.VeterinarianRepository;
import com.vetremoto.identity.domain.Role;
import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.domain.UserRole;
import com.vetremoto.identity.repository.RoleRepository;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.repository.UserRepository;
import com.vetremoto.identity.repository.UserRoleRepository;
import com.vetremoto.shared.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Logica compartilhada de semeadura da conta de demonstracao (1 tenant +
 * 5 usuarios, um por papel-chave, + perfil de veterinario). Usada pelo
 * {@link DevDataSeeder} (perfis {@code dev}/{@code docker}, sempre) e pelo
 * {@link ProdBootstrapSeeder} (perfil {@code prod}, so com o banco vazio e
 * {@code vetremoto.bootstrap.enabled=true}).
 *
 * <p>Sem contexto de requisicao HTTP: cada operacao seta o {@link TenantContext}
 * (escopo global + tenant) ANTES da chamada de repositorio — o
 * {@code TenantTransactionInterceptor} dispara na propria transacao do Spring
 * Data e aplica os {@code SET LOCAL app.*} com esses valores.</p>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DemoAccountSeeder {

    private final TenantRepository tenantRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final VeterinarianRepository veterinarianRepository;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    /** Idempotente: usuarios/tenant ja existentes (por email/slug) sao reaproveitados. */
    public void seedDemoAccounts(String password) {
        TenantContext.setGlobalScope(true);
        try {
            Tenant tenant = seedTenant();
            seedUser("cidadao@joaopessoa.dev.local", "Maria Cidada", tenant.getId(), "citizen", password);
            seedUser("vet@joaopessoa.dev.local", "Dr. Joao Veterinario", tenant.getId(), "veterinarian", password);
            seedUser("admin@joaopessoa.dev.local", "Ana Gestora Municipal", tenant.getId(), "municipal_admin", password);
            seedUser("platform@vetremoto.dev.local", "Root Plataforma", null, "platform_admin", password);
        } finally {
            TenantContext.clear();
        }
    }

    private Tenant seedTenant() {
        return tenantRepository.findBySlug("joaopessoa").orElseGet(() -> {
            Tenant t = new Tenant();
            t.setName("Prefeitura de Joao Pessoa");
            t.setSlug("joaopessoa");
            t.setStatus(Tenant.TenantStatus.active);
            log.info("[seed] Tenant demo criado: joaopessoa");
            return tenantRepository.save(t);
        });
    }

    private void seedUser(String email, String fullName, UUID tenantId, String roleCode, String password) {
        TenantContext.set(tenantId);

        User user = (tenantId != null)
                ? userRepository.findByEmailIgnoreCaseAndTenantId(email, tenantId).orElse(null)
                : userRepository.findGlobalUserByEmail(email).orElse(null);

        if (user == null) {
            user = new User();
            user.setTenantId(tenantId);
            user.setFullName(fullName);
            user.setEmail(email);
            user.setPasswordHash(passwordEncoder.encode(password));
            user.setStatus(User.UserStatus.active);
            user = userRepository.save(user);
            log.info("[seed] Usuario criado: {} (role={})", email, roleCode);
        }

        UUID roleId = resolveRoleId(roleCode);
        boolean alreadyGranted = userRoleRepository.findByUserId(user.getId()).stream()
                .anyMatch(ur -> ur.getRoleId().equals(roleId));
        if (!alreadyGranted) {
            UserRole grant = new UserRole();
            grant.setUserId(user.getId());
            grant.setRoleId(roleId);
            grant.setTenantId(tenantId);
            userRoleRepository.save(grant);
        }

        // "veterinarian" e um papel de RBAC, mas atuar como vet exige tambem um
        // perfil na tabela `veterinarians` (crmv, especialidades, disponibilidade)
        // — nao provisionado automaticamente, ao contrario do Tutor (lazy no PetService).
        if ("veterinarian".equals(roleCode) && veterinarianRepository.findByUserId(user.getId()).isEmpty()) {
            Veterinarian vet = new Veterinarian();
            vet.setTenantId(tenantId);
            vet.setUserId(user.getId());
            vet.setCrmv("CRMV-PB-0001");
            vet.setAvailabilityStatus(AvailabilityStatus.available);
            veterinarianRepository.save(vet);
            log.info("[seed] Perfil de veterinario criado para {}", email);
        }
    }

    private UUID resolveRoleId(String code) {
        Role role = roleRepository.findByCode(code)
                .orElseThrow(() -> new IllegalStateException(
                        "Role '" + code + "' nao encontrada — V11__Seed_Roles_And_Permissions.sql rodou?"));
        return role.getId();
    }
}
