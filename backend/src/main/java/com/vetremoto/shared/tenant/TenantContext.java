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
    }
}
