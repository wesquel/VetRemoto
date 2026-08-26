package com.vetremoto;

import org.junit.jupiter.api.Test;

/**
 * Teste de contexto do Spring Boot.
 *
 * <p>Valida que a aplicacao sobe corretamente com todas as configuracoes
 * do perfil {@code test} (Testcontainers para PostgreSQL + Redis reais —
 * ver {@link AbstractIntegrationTest}).</p>
 *
 * <p>IMPORTANTE: usa perfil {@code test}, nunca {@code dev} ou {@code prod},
 * para garantir isolamento entre ambientes.</p>
 */
class VetRemotoApplicationTests extends AbstractIntegrationTest {

    @Test
    void contextLoads() {
        // Se o contexto do Spring sobe sem excecao, o teste passa.
        // Valida configuracao de beans, seguranca, datasource e flyway migrations.
    }
}
