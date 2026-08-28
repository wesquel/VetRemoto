package com.vetremoto.identity.service;

import com.vetremoto.identity.domain.Role;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.domain.UserRole;
import com.vetremoto.identity.dto.CreateUserRequest;
import com.vetremoto.identity.dto.UserAdminResponse;
import com.vetremoto.identity.repository.RoleRepository;
import com.vetremoto.identity.repository.UserRepository;
import com.vetremoto.identity.repository.UserRoleRepository;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.exception.ConflictException;
import com.vetremoto.shared.exception.ForbiddenException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.security.SecurityUtils;
import com.vetremoto.shared.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

/**
 * Gestao de contas de usuario (staff) por um admin — cadastro, status e papeis.
 *
 * <p><b>Isolamento de tenant:</b> a tabela {@code users} nao tem politica RLS
 * (diferente de {@code pets}/{@code appointments}/{@code user_roles}) — o
 * isolamento entre municipios para todo metodo aqui e feito explicitamente em
 * codigo via {@link #resolveUserInScope(UUID)}, nao vem de graca do Postgres.</p>
 *
 * <p><b>Escalada de privilegio:</b> um ator de escopo tenant
 * ({@code municipal_admin}/{@code municipal_manager}) nunca pode conceder nem
 * criar um usuario com papel de escopo global ({@link #GLOBAL_ONLY_ROLES}) —
 * ver {@link #assertRoleGrantAllowed(Role)}.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UserAdminService {

    /** Papeis que so existem em escopo global — nunca concedidos por um ator tenant-scoped. */
    private static final Set<String> GLOBAL_ONLY_ROLES = Set.of("platform_admin", "auditor", "support");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * Lista usuarios. Ator tenant-scoped: sempre o proprio tenant (ignora
     * {@code tenantIdOverride}). Ator global: usa {@code tenantIdOverride} se
     * informado; senao mostra so usuarios de escopo global — nunca vaza todo
     * mundo de todo tenant por omissao.
     */
    @Transactional(readOnly = true)
    public Page<UserAdminResponse> list(Pageable pageable, UUID tenantIdOverride) {
        Page<User> page;
        if (SecurityUtils.isGlobalScope()) {
            page = (tenantIdOverride != null)
                    ? userRepository.findByTenantId(tenantIdOverride, pageable)
                    : userRepository.findByTenantIdIsNull(pageable);
        } else {
            page = userRepository.findByTenantId(TenantContext.getRequired(), pageable);
        }
        return page.map(this::toResponse);
    }

    @Transactional
    public UserAdminResponse create(CreateUserRequest request) {
        Role role = roleRepository.findByCode(request.roleCode())
                .orElseThrow(() -> new BusinessRuleException("Papel invalido: " + request.roleCode()));
        assertRoleGrantAllowed(role);

        UUID tenantId;
        if (SecurityUtils.isGlobalScope()) {
            if (!GLOBAL_ONLY_ROLES.contains(role.getCode())) {
                throw new BusinessRuleException(
                        "Papeis de municipio sao cadastrados na gestao de usuarios do proprio municipio, nao aqui.");
            }
            tenantId = null;
        } else {
            tenantId = TenantContext.getRequired();
        }

        if (userRepository.existsByEmailIgnoreCaseAndTenantId(request.email(), tenantId)) {
            throw new ConflictException("Ja existe um usuario com este e-mail neste escopo.");
        }

        User user = new User();
        user.setTenantId(tenantId);
        user.setFullName(request.fullName());
        user.setEmail(request.email());
        user.setPhone(request.phone());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setStatus(User.UserStatus.active);
        user = userRepository.save(user);

        UserRole grant = new UserRole();
        grant.setUserId(user.getId());
        grant.setRoleId(role.getId());
        grant.setTenantId(tenantId);
        grant.setGrantedBy(SecurityUtils.getCurrentUserId());
        userRoleRepository.save(grant);

        log.info("Usuario criado por admin: userId={}, role={}", user.getId(), role.getCode());
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public UserAdminResponse getById(UUID userId) {
        return toResponse(resolveUserInScope(userId));
    }

    @Transactional
    public UserAdminResponse updateStatus(UUID userId, User.UserStatus status) {
        User user = resolveUserInScope(userId);
        user.setStatus(status);
        userRepository.save(user);
        log.info("Status de userId={} alterado para {}", userId, status);
        return toResponse(user);
    }

    @Transactional
    public UserAdminResponse grantRole(UUID userId, String roleCode) {
        User user = resolveUserInScope(userId);
        Role role = roleRepository.findByCode(roleCode)
                .orElseThrow(() -> new BusinessRuleException("Papel invalido: " + roleCode));
        assertRoleGrantAllowed(role);

        boolean alreadyGranted = userRoleRepository.findByUserId(userId).stream()
                .anyMatch(ur -> ur.getRoleId().equals(role.getId())
                        && Objects.equals(ur.getTenantId(), user.getTenantId()));
        if (alreadyGranted) {
            throw new ConflictException("Usuario ja possui este papel.");
        }

        UserRole grant = new UserRole();
        grant.setUserId(userId);
        grant.setRoleId(role.getId());
        grant.setTenantId(user.getTenantId());
        grant.setGrantedBy(SecurityUtils.getCurrentUserId());
        userRoleRepository.save(grant);

        log.info("Papel {} concedido a userId={}", role.getCode(), userId);
        return toResponse(user);
    }

    @Transactional
    public UserAdminResponse revokeRole(UUID userId, UUID roleId) {
        User user = resolveUserInScope(userId);
        UserRole grant = userRoleRepository.findByUserId(userId).stream()
                .filter(ur -> ur.getRoleId().equals(roleId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Concessao de papel", roleId));

        userRoleRepository.delete(grant);
        log.info("Papel roleId={} revogado de userId={}", roleId, userId);
        return toResponse(user);
    }

    /** Desativa o MFA de um usuario do tenant do admin, sem exigir o codigo OTP (recuperacao). */
    @Transactional
    public void disableMfaForUser(UUID userId) {
        User user = resolveUserInScope(userId);
        user.setMfaEnabled(false);
        user.setMfaSecret(null);
        userRepository.save(user);
        log.info("MFA desativado por admin para userId={}", userId);
    }

    // ── Helpers privados ─────────────────────────────────────────────────────

    /**
     * Resolve o usuario garantindo o isolamento de tenant que o Postgres nao
     * garante sozinho aqui: ator tenant-scoped so enxerga usuarios do proprio
     * tenant — usuario de outro tenant "nao existe" pra ele (404, nao 403, pra
     * nao revelar que a conta existe em outro municipio).
     */
    private User resolveUserInScope(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));

        if (!SecurityUtils.isGlobalScope() && !Objects.equals(user.getTenantId(), TenantContext.getRequired())) {
            throw new ResourceNotFoundException("Usuario", userId);
        }
        return user;
    }

    /** Ator tenant-scoped nunca concede/cria um papel de escopo global. */
    private void assertRoleGrantAllowed(Role role) {
        if (!SecurityUtils.isGlobalScope() && GLOBAL_ONLY_ROLES.contains(role.getCode())) {
            throw new ForbiddenException("Papel de escopo global nao pode ser concedido por um admin municipal.");
        }
    }

    private UserAdminResponse toResponse(User user) {
        List<String> roles = userRoleRepository.findRoleCodesForUser(user.getId());
        return UserAdminResponse.from(user, roles);
    }
}
