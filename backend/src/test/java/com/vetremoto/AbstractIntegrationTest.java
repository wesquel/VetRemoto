package com.vetremoto;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.web.WebAppConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.containers.GenericContainer;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;

/**
 * Base para testes de integracao: Postgres real (via URL {@code jdbc:tc:...},
 * ja usado no perfil {@code test}) + Redis real via Testcontainers.
 *
 * <p>Antes, {@code application-test.yml} apontava Redis para um {@code localhost:6370}
 * fixo, presumindo um processo externo rodando fora do controle do teste — fragil
 * e nao documentado. Aqui o container e gerenciado pelo proprio JUnit e a porta e
 * injetada dinamicamente, com o mesmo rigor ja usado para o Postgres.</p>
 *
 * <p><b>Padrao "singleton container":</b> o Redis e iniciado uma unica vez, num
 * bloco {@code static} (SEM {@code @Container}/{@code @Testcontainers} nesta classe)
 * — se fosse gerenciado pela extensao do JUnit, cada subclasse concreta
 * (v. {@code RbacBoundaryTest}, {@code AuthSecurityTest}) dispararia seu proprio
 * ciclo de vida sobre o MESMO campo {@code static} herdado, e a extensao encerra o
 * container no {@code afterAll} da PRIMEIRA classe que terminar — derrubando o
 * Redis embaixo de qualquer outra subclasse que ainda precise dele na mesma
 * execucao da suite. O container assim iniciado fica de pe ate a JVM encerrar
 * (limpo pelo proprio Ryuk do Testcontainers, sem precisar de {@code stop()} manual).</p>
 *
 * <p>{@code MockMvc} e montado manualmente a partir do {@link WebApplicationContext}
 * (nao via {@code @AutoConfigureMockMvc} — este Spring Boot reorganizou os
 * test-slices e a anotacao nao esta disponivel nesta versao do
 * {@code spring-boot-test-autoconfigure}). Abordagem equivalente, baseada
 * apenas em {@code spring-test} core, estavel entre versoes do Boot.</p>
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@WebAppConfiguration
@ActiveProfiles("test")
public abstract class AbstractIntegrationTest {

    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine")
            .withExposedPorts(6379);

    static {
        REDIS.start();
    }

    @DynamicPropertySource
    static void redisProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.data.redis.host", REDIS::getHost);
        registry.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
    }

    @Autowired
    private WebApplicationContext webApplicationContext;

    protected MockMvc mockMvc;

    @BeforeEach
    void setUpMockMvc() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();
    }
}
