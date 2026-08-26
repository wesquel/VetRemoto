package com.vetremoto.shared.tenant;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Filtro responsavel por popular o {@link TenantContext} com o {@code tenant_id}
 * do JWT autenticado pelo Spring Security.
 *
 * <p>Executa <b>apos</b> o filtro de autenticacao JWT do Spring Security
 * (via {@link org.springframework.security.web.SecurityFilterChain} — ordem
 * configurada em {@link com.vetremoto.config.SecurityConfig}).</p>
 *
 * <p><b>Seguranca:</b> o {@code tenant_id} e extraido exclusivamente do JWT ja
 * validado — nunca de headers, query params ou body da requisicao.
 * Atores de escopo global (platform_admin, auditor global) tem
 * {@code tenant_id = null} no token, o que e armazenado como {@link java.util.Optional#empty()}
 * no contexto.</p>
 *
 * <p><b>Limpeza obrigatoria:</b> o {@link TenantContext#clear()} e chamado no bloco
 * {@code finally}, garantindo que threads reutilizadas do pool do servidor
 * nao herdem o contexto de requisicoes anteriores.</p>
 */
@Slf4j
@Component
public class TenantFilter extends OncePerRequestFilter {

    private static final String TENANT_CLAIM = "tenant_id";
    private static final String GLOBAL_SCOPE_CLAIM = "is_global_scope";
    private static final String MDC_TENANT_ID = "tenant_id";
    private static final String MDC_USER_ID = "user_id";

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        try {
            extractAndSetTenant();
            filterChain.doFilter(request, response);
        } finally {
            // CRITICO: limpa o ThreadLocal SEMPRE, mesmo em caso de excecao.
            // Sem isso, uma thread reutilizada pelo pool do servidor herdaria
            // silenciosamente o tenant_id de uma requisicao anterior.
            TenantContext.clear();
            MDC.remove(MDC_TENANT_ID);
            MDC.remove(MDC_USER_ID);
        }
    }

    private void extractAndSetTenant() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            // Requisicao nao autenticada (ex: /auth/login, /actuator/health).
            // TenantContext permanece vazio — nao ha tenant a definir.
            return;
        }

        if (authentication.getPrincipal() instanceof Jwt jwt) {
            String tenantIdStr = jwt.getClaimAsString(TENANT_CLAIM);

            if (tenantIdStr != null && !tenantIdStr.isBlank()) {
                try {
                    UUID tenantId = UUID.fromString(tenantIdStr);
                    TenantContext.set(tenantId);
                    MDC.put(MDC_TENANT_ID, tenantIdStr);
                    log.debug("TenantContext definido: tenant_id={}", tenantId);
                } catch (IllegalArgumentException e) {
                    log.warn("tenant_id invalido no JWT: '{}' — requisicao sera rejeitada pelo servico.", tenantIdStr);
                }
            } else {
                // tenant_id ausente = ator de escopo global (platform_admin, auditor global).
                // TenantContext permanece vazio (Optional.empty) — intencional.
                log.debug("JWT sem tenant_id — ator de escopo global.");
            }

            boolean isGlobalScope = Boolean.TRUE.equals(jwt.getClaimAsBoolean(GLOBAL_SCOPE_CLAIM));
            TenantContext.setGlobalScope(isGlobalScope);

            if (jwt.getSubject() != null) {
                MDC.put(MDC_USER_ID, jwt.getSubject());
            }
        }
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        // Rotas publicas nao precisam de contexto de tenant.
        String path = request.getRequestURI();
        return path.startsWith("/actuator/")
                || path.startsWith("/api-docs")
                || path.startsWith("/swagger-ui");
    }
}
