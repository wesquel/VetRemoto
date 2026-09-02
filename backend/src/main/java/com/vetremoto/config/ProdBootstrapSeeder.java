package com.vetremoto.config;

import com.vetremoto.identity.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Bootstrap de conta em {@code prod} — cria o tenant + usuarios de acesso quando
 * o banco sobe vazio (tipico apos {@code terraform destroy} + {@code apply} num
 * ambiente de teste, onde o RDS e recriado do zero e o {@code DevDataSeeder} nao
 * roda).
 *
 * <p>Guardas:
 * <ul>
 *   <li>{@code @Profile("prod")} + {@code vetremoto.bootstrap.enabled=true}
 *       (env {@code VETREMOTO_BOOTSTRAP_ENABLED}) — desligar quando o ambiente
 *       tiver dado real.</li>
 *   <li>So semeia se {@code users} estiver <b>vazia</b> — nunca toca num banco
 *       que ja tem gente.</li>
 * </ul>
 *
 * <p>Mesmos logins do {@code DevDataSeeder} (ex.: {@code platform@vetremoto.dev.local}),
 * senha vinda de {@code vetremoto.bootstrap.password} (env
 * {@code VETREMOTO_BOOTSTRAP_PASSWORD}, default {@code Senha@123}).</p>
 */
@Slf4j
@Component
@Profile("prod")
@ConditionalOnProperty(name = "vetremoto.bootstrap.enabled", havingValue = "true")
public class ProdBootstrapSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final DemoAccountSeeder demoAccountSeeder;
    private final String bootstrapPassword;

    public ProdBootstrapSeeder(
            UserRepository userRepository,
            DemoAccountSeeder demoAccountSeeder,
            @Value("${vetremoto.bootstrap.password:Senha@123}") String bootstrapPassword) {
        this.userRepository = userRepository;
        this.demoAccountSeeder = demoAccountSeeder;
        this.bootstrapPassword = bootstrapPassword;
    }

    @Override
    public void run(String... args) {
        long users = userRepository.count(); // `users` nao tem RLS — count direto
        if (users > 0) {
            log.info("[bootstrap] Banco ja tem {} usuario(s) — nada a semear.", users);
            return;
        }
        log.warn("[bootstrap] Banco vazio e vetremoto.bootstrap.enabled=true — semeando conta de acesso.");
        demoAccountSeeder.seedDemoAccounts(bootstrapPassword);
        log.warn("[bootstrap] Concluido. Desligue vetremoto.bootstrap.enabled quando houver dado real.");
    }
}
