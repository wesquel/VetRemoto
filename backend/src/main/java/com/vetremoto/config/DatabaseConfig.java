package com.vetremoto.config;

import com.zaxxer.hikari.HikariDataSource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.jdbc.autoconfigure.DataSourceProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;

/**
 * Configuracao do DataSource HikariCP para o VetRemoto.
 *
 * <h3>Mitigacao de vazamento de tenant entre conexoes (secao 0.1c do modelo)</h3>
 * <p>O risco: o HikariCP reutiliza conexoes fisicas entre requisicoes. Um
 * {@code SET app.current_tenant_id} de sessao que nao seja limpo ao devolver
 * a conexao ao pool pode vazar silenciosamente para a proxima requisicao.</p>
 *
 * <p><b>Mitigacao primaria</b> (em {@link com.vetremoto.shared.tenant.TenantTransactionInterceptor}):
 * usar {@code SET LOCAL} (escopado a transacao) em vez de {@code SET} de sessao.
 * O PostgreSQL reverte automaticamente no COMMIT/ROLLBACK.</p>
 *
 * <p><b>Mitigacao secundaria (defesa em profundidade)</b>: o {@code connectionInitSql}
 * abaixo executa um {@code RESET app.current_tenant_id} a cada vez que uma conexao
 * e inicializada no pool — garante estado limpo mesmo em cenarios de fallback onde
 * um {@code SET} de sessao tenha sido usado acidentalmente fora de uma transacao
 * gerenciada pelo Spring.</p>
 */
@Slf4j
@Configuration
public class DatabaseConfig {

    @Bean
    @Primary
    @ConfigurationProperties("spring.datasource.hikari")
    public DataSource dataSource(DataSourceProperties properties) {
        HikariDataSource dataSource = properties
                .initializeDataSourceBuilder()
                .type(HikariDataSource.class)
                .build();

        // Defesa em profundidade contra vazamento de tenant_id entre conexoes:
        // RESET garante que o parametro de sessao esteja limpo ao criar/reciclar conexao.
        dataSource.setConnectionInitSql("SELECT 1; RESET app.current_tenant_id;");

        log.info("HikariCP configurado: pool={}, max-size={}",
                dataSource.getPoolName(),
                dataSource.getMaximumPoolSize());

        return dataSource;
    }
}
