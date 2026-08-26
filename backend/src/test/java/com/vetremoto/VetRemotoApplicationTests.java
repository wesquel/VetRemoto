package com.vetremoto;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * Teste de contexto do Spring Boot.
 *
 * <p>Valida que a aplicacao sobe corretamente com todas as configuracoes
 * do perfil {@code test} (Testcontainers para PostgreSQL + Redis mock).</p>
 *
 * <p>IMPORTANTE: usa perfil {@code test}, nunca {@code dev} ou {@code prod},
 * para garantir isolamento entre ambientes.</p>
 */
@SpringBootTest
@ActiveProfiles("test")
class VetRemotoApplicationTests {

    @Test
    void contextLoads() {
        // Se o contexto do Spring sobe sem excecao, o teste passa.
        // Valida configuracao de beans, seguranca, datasource e flyway migrations.
    }
}
