package com.vetremoto.shared.tenant;

import java.util.Optional;
import java.util.UUID;

/**
 * Armazena o {@code tenant_id} da requisicao corrente via {@link ThreadLocal}.
 *
 * <p><b>Ciclo de vida:</b>
 * <ol>
 *   <li>O {@link TenantFilter} popula o contexto ao iniciar a requisicao,
 *       extraindo o {@code tenant_id} do JWT autenticado.</li>
 *   <li>Qualquer camada da aplicacao (Service, Repository, listeners de eventos)
 *       pode consultar o tenant corrente via {@link #get()}.</li>
 *   <li>O {@link TenantFilter} chama {@link #clear()} no bloco {@code finally}
 *       para evitar vazamento de contexto entre requisicoes no mesmo thread do pool.</li>
 * </ol>
 * </p>
 *
 * <p><b>Seguranca critica:</b> o {@code tenant_id} armazenado aqui nunca vem do
 * payload ou query param do cliente — apenas do JWT validado pelo Spring Security.
 * O {@link TenantFilter} e responsavel por essa garantia.</p>
 *
 * <p><b>RLS:</b> o {@link TenantTransactionInterceptor} usa este valor para executar
 * {@code SET LOCAL app.current_tenant_id = '<uuid>'} dentro de cada transacao,
 * ativando o Row Level Security do PostgreSQL como defesa em profundidade.</p>
 */
public final class TenantContext {

    private static final ThreadLocal<UUID> TENANT_ID = new ThreadLocal<>();

    /**
     * Escopo global (platform_admin, auditor global). Populado pelo {@link TenantFilter}
     * a partir da claim {@code is_global_scope} do JWT para requisicoes autenticadas.
     *
     * <p><b>Seguranca:</b> o default (ausencia de valor) e sempre {@code false} — uma
     * requisicao sem contexto explicito nunca enxerga dados de outros tenants "por
     * acidente". Apenas {@link #runAsGlobalSystem(Runnable)} liga este escopo fora de
     * uma requisicao HTTP autenticada, e faz isso de forma explicita e temporaria
     * (jobs {@code @Scheduled} de sistema).</p>
     */
    private static final ThreadLocal<Boolean> GLOBAL_SCOPE = new ThreadLocal<>();

    private TenantContext() {
        // Classe utilitaria — nao instanciavel.
    }

    /**
     * Define o tenant da requisicao corrente.
     * Chamado exclusivamente pelo {@link TenantFilter}.
     */
    public static void set(UUID tenantId) {
        TENANT_ID.set(tenantId);
    }

    /**
     * Define o escopo global da requisicao corrente (claim {@code is_global_scope} do JWT).
     * Chamado exclusivamente pelo {@link TenantFilter}.
     */
    public static void setGlobalScope(boolean isGlobalScope) {
        GLOBAL_SCOPE.set(isGlobalScope);
    }

    /**
     * Retorna se a requisicao/tarefa corrente tem escopo global.
     * Default {@code false} quando nao definido (fail closed).
     */
    public static boolean isGlobalScope() {
        return Boolean.TRUE.equals(GLOBAL_SCOPE.get());
    }

    /**
     * Executa {@code task} com escopo global ligado, restaurando o estado anterior ao final.
     *
     * <p>Uso exclusivo de tarefas de sistema sem {@code SecurityContext} (jobs
     * {@code @Scheduled} de billing que precisam enxergar todos os tenants). Nunca usar
     * para "consertar" uma requisicao HTTP sem autenticacao — isso seria uma escalada de
     * privilegio silenciosa.</p>
     */
    public static void runAsGlobalSystem(Runnable task) {
        Boolean previous = GLOBAL_SCOPE.get();
        GLOBAL_SCOPE.set(true);
        try {
            task.run();
        } finally {
            if (previous == null) {
                GLOBAL_SCOPE.remove();
            } else {
                GLOBAL_SCOPE.set(previous);
            }
        }
    }

    /**
     * Retorna o tenant da requisicao corrente.
     *
     * @return {@link Optional} com o tenant_id, ou vazio para atores de escopo global
     *         (platform_admin, auditor global) cujo tenant_id e NULL no JWT.
     */
    public static Optional<UUID> get() {
        return Optional.ofNullable(TENANT_ID.get());
    }

    /**
     * Retorna o tenant_id ou lanca excecao se ausente.
     * Use em contextos onde o tenant e obrigatorio (ex.: rotas de cidadao/veterinario).
     *
     * @throws com.vetremoto.shared.exception.TenantContextException se o contexto estiver vazio.
     */
    public static UUID getRequired() {
        return get().orElseThrow(() ->
                new com.vetremoto.shared.exception.TenantContextException(
                        "Contexto de tenant nao encontrado. O token JWT deve conter tenant_id."
                )
        );
    }

    /**
     * Remove o tenant do ThreadLocal.
     * <b>Deve ser chamado no finally do {@link TenantFilter}</b> para garantir
     * que threads reutilizadas pelo pool de threads do servidor nao herdem o
     * contexto de requisicoes anteriores.
     */
    public static void clear() {
        TENANT_ID.remove();
        GLOBAL_SCOPE.remove();
    }
}
