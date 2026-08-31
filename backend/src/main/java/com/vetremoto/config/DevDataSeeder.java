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
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Semeia dados de demonstracao (1 tenant + 4 usuarios, um por papel-chave) para
 * testes manuais ponta a ponta contra o Postgres do Docker. So roda no perfil
 * {@code dev}; nao mexe em migrations Flyway — e dado de teste, nao schema.
 *
 * <p>Senha de todos os usuarios semeados: {@code Senha@123}.</p>
 */
@Slf4j
@Component
@Profile({"dev", "docker"})
@RequiredArgsConstructor
public class DevDataSeeder implements CommandLineRunner {

    private static final String DEMO_PASSWORD = "Senha@123";

    private final TenantRepository tenantRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final VeterinarianRepository veterinarianRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        // Sem contexto de requisicao HTTP aqui — declaramos explicitamente o escopo
        // de sistema (cobre as tabelas com RLS de escopo duplo, ex.: user_roles).
        // Cada seedUser(...) abaixo tambem seta o tenant_id ANTES da sua propria
        // chamada @Transactional — tabelas de RLS simples (ex.: veterinarians) exigem
        // o `app.current_tenant_id` correto, que o interceptor so aplica uma vez por
        // invocacao de metodo @Transactional (nao por statement dentro de um metodo
        // maior), entao cada usuario precisa da sua propria chamada transacional.
        TenantContext.setGlobalScope(true);
        try {
            Tenant tenant = seedTenant();
            seedUser("cidadao@joaopessoa.dev.local", "Maria Cidada", tenant.getId(), "citizen");
            seedUser("vet@joaopessoa.dev.local", "Dr. Joao Veterinario", tenant.getId(), "veterinarian");
            seedUser("admin@joaopessoa.dev.local", "Ana Gestora Municipal", tenant.getId(), "municipal_admin");
            seedUser("platform@vetremoto.dev.local", "Root Plataforma", null, "platform_admin");
        } finally {
            TenantContext.clear();
        }
    }

    @Transactional
    protected Tenant seedTenant() {
        return tenantRepository.findBySlug("joaopessoa").orElseGet(() -> {
            Tenant t = new Tenant();
            t.setName("Prefeitura de Joao Pessoa");
            t.setSlug("joaopessoa");
            t.setStatus(Tenant.TenantStatus.active);
            log.info("[dev-seed] Tenant demo criado: joaopessoa");
            return tenantRepository.save(t);
        });
    }

    private void seedUser(String email, String fullName, UUID tenantId, String roleCode) {
        TenantContext.set(tenantId);
        doSeedUser(email, fullName, tenantId, roleCode);
    }

    @Transactional
    protected void doSeedUser(String email, String fullName, UUID tenantId, String roleCode) {
        User user = (tenantId != null)
                ? userRepository.findByEmailIgnoreCaseAndTenantId(email, tenantId).orElse(null)
                : userRepository.findGlobalUserByEmail(email).orElse(null);

        if (user == null) {
            user = new User();
            user.setTenantId(tenantId);
            user.setFullName(fullName);
            user.setEmail(email);
            user.setPasswordHash(passwordEncoder.encode(DEMO_PASSWORD));
            user.setStatus(User.UserStatus.active);
            user = userRepository.save(user);
            log.info("[dev-seed] Usuario criado: {} (role={})", email, roleCode);
        }

        boolean alreadyGranted = userRoleRepository.findByUserId(user.getId()).stream()
                .anyMatch(ur -> ur.getRoleId().equals(resolveRoleId(roleCode)));
        if (!alreadyGranted) {
            UserRole grant = new UserRole();
            grant.setUserId(user.getId());
            grant.setRoleId(resolveRoleId(roleCode));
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
            log.info("[dev-seed] Perfil de veterinario criado para {}", email);
        }
    }

    private UUID resolveRoleId(String code) {
        Role role = roleRepository.findByCode(code)
                .orElseThrow(() -> new IllegalStateException(
                        "Role '" + code + "' nao encontrada — V11__Seed_Roles_And_Permissions.sql rodou?"));
        return role.getId();
    }
}
