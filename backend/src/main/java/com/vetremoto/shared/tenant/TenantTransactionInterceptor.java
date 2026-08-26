package com.vetremoto.shared.tenant;

import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Aspecto que executa {@code SET LOCAL app.current_tenant_id = '<uuid>'}
 * no inicio de cada metodo {@link Transactional} da aplicacao.
 *
 * <h3>Por que SET LOCAL e nao SET?</h3>
 * <p>{@code SET LOCAL} e escopado a transacao atual e e revertido
 * automaticamente pelo PostgreSQL no {@code COMMIT} ou {@code ROLLBACK}.
 * Isso elimina por design o risco de uma conexao do HikariCP devolvida ao
 * pool "vazar" o {@code tenant_id} de uma requisicao anterior para a proxima
 * que reutilizar aquela conexao fisica.</p>
 *
 * <p>Com {@code SET} (de sessao), se o codigo esquecer de limpar, a conexao
 * retorna ao pool com o tenant_id setado — a proxima requisicao que a reutilizar
 * vera dados do tenant errado, mesmo que tenha seu proprio tenant_id correto.
 * {@code SET LOCAL} torna esse risco impossivel por construcao.</p>
 *
 * <p>Ref: modelo-de-dados secao 0.1c.</p>
 *
 * <h3>Escopo global</h3>
 * <p>Para atores de escopo global (platform_admin, auditor global), cujo
 * {@code tenant_id} e {@link java.util.Optional#empty()}, o SET LOCAL nao
 * e executado — a consulta ve todos os tenants, controlada pela politica RLS
 * de {@code is_global_scope} setada separadamente.</p>
 */
@Slf4j
@Aspect
@Component
public class TenantTransactionInterceptor {

    private final JdbcTemplate jdbcTemplate;

    public TenantTransactionInterceptor(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Around("@annotation(org.springframework.transaction.annotation.Transactional)")
    public Object setTenantContext(ProceedingJoinPoint joinPoint) throws Throwable {
        TenantContext.get().ifPresent(this::applyTenantToSession);
        applyGlobalScopeToSession(TenantContext.isGlobalScope());
        return joinPoint.proceed();
    }

    private void applyTenantToSession(UUID tenantId) {
        // SET LOCAL: escopado a transacao corrente.
        // Revertido automaticamente no COMMIT/ROLLBACK — nao vaza entre conexoes.
        jdbcTemplate.execute("SET LOCAL app.current_tenant_id = '" + tenantId + "'");
        log.trace("SET LOCAL app.current_tenant_id = '{}'", tenantId);
    }

    /**
     * Tabelas com politica RLS dupla (tenant OU escopo global — ex.: contracts,
     * usage_events, invoices, audit_logs, user_roles) dependem desta GUC para que
     * platform_admin/auditor enxerguem dados de todos os tenants. Setada em toda
     * transacao (default {@code false} — fail closed quando nao ha contexto).
     */
    private void applyGlobalScopeToSession(boolean isGlobalScope) {
        jdbcTemplate.execute("SET LOCAL app.is_global_scope = '" + isGlobalScope + "'");
        log.trace("SET LOCAL app.is_global_scope = '{}'", isGlobalScope);
    }
}
