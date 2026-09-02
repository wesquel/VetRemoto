package com.vetremoto.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Semeia dados de demonstracao (1 tenant + 5 usuarios, um por papel-chave) para
 * testes manuais ponta a ponta. So roda nos perfis {@code dev}/{@code docker};
 * nao mexe em migrations Flyway — e dado de teste, nao schema. A logica de fato
 * vive no {@link DemoAccountSeeder}, compartilhada com o {@link ProdBootstrapSeeder}.
 *
 * <p>Senha de todos os usuarios semeados: {@code Senha@123}.</p>
 */
@Slf4j
@Component
@Profile({"dev", "docker"})
@RequiredArgsConstructor
public class DevDataSeeder implements CommandLineRunner {

    private static final String DEMO_PASSWORD = "Senha@123";

    private final DemoAccountSeeder demoAccountSeeder;

    @Override
    public void run(String... args) {
        demoAccountSeeder.seedDemoAccounts(DEMO_PASSWORD);
    }
}
