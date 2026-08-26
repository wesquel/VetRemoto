package com.vetremoto.shared.security;

import com.vetremoto.shared.exception.TenantContextException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Utilitarios para acessar informacoes do usuario autenticado a partir
 * do {@link org.springframework.security.core.context.SecurityContext}.
 *
 * <p>Uso nos Services e Controllers — elimina acoplamento direto ao
 * {@link SecurityContextHolder} espalhado por toda a aplicacao.</p>
 *
 * <pre>{@code
 * // Exemplo de uso em um Service:
 * UUID currentUser = SecurityUtils.getCurrentUserId();
 * UUID tenant      = SecurityUtils.getCurrentTenantId().orElseThrow(...);
 * boolean isAdmin  = SecurityUtils.hasRole("platform_admin");
 * }</pre>
 */
public final class SecurityUtils {

    private SecurityUtils() {}

    /** Retorna o user_id (sub) do JWT autenticado. */
    public static UUID getCurrentUserId() {
        return UUID.fromString(getJwt().getSubject());
    }

    /**
     * Retorna o tenant_id do JWT autenticado.
     * {@link Optional#empty()} para atores de escopo global (platform_admin, etc.).
     */
    public static Optional<UUID> getCurrentTenantId() {
        String tenantIdStr = getJwt().getClaimAsString("tenant_id");
        if (tenantIdStr == null || tenantIdStr.isBlank()) {
            return Optional.empty();
        }
        return Optional.of(UUID.fromString(tenantIdStr));
    }

    /**
     * Retorna o tenant_id ou lanca excecao se ausente.
     * Use em endpoints que exigem escopo de municipio.
     */
    public static UUID getRequiredTenantId() {
        return getCurrentTenantId().orElseThrow(() ->
                new TenantContextException("Operacao requer escopo de tenant. Token sem tenant_id.")
        );
    }

    /** Verifica se o ator corrente possui o papel informado. */
    public static boolean hasRole(String role) {
        return getAuthentication()
                .getAuthorities()
                .stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(a -> a.equals("ROLE_" + role) || a.equals(role));
    }

    /** Retorna a lista de papeis do usuario autenticado. */
    public static List<String> getCurrentRoles() {
        List<String> roles = getJwt().getClaimAsStringList("roles");
        return roles != null ? roles : List.of();
    }

    /**
     * Verifica se o ator tem escopo global (platform_admin, support, auditor global).
     * Esses atores podem visualizar dados de qualquer tenant.
     */
    public static boolean isGlobalScope() {
        return Boolean.TRUE.equals(getJwt().getClaimAsBoolean("is_global_scope"));
    }

    // ── Privados ─────────────────────────────────────────────────────────────

    private static Authentication getAuthentication() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new IllegalStateException("Sem autenticacao no SecurityContext.");
        }
        return auth;
    }

    private static Jwt getJwt() {
        Authentication auth = getAuthentication();
        if (auth.getPrincipal() instanceof Jwt jwt) {
            return jwt;
        }
        throw new IllegalStateException("Principal nao e um JWT. Verifique a configuracao de seguranca.");
    }
}
