package com.vetremoto.config;

import com.vetremoto.shared.tenant.TenantFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * Configuracao de seguranca central da aplicacao VetRemoto.
 *
 * <h3>Estrategia de Auth (duas etapas)</h3>
 * <ul>
 *   <li><b>MVP:</b> JWT emitido e validado pela propria aplicacao Spring Security.
 *       Chave RSA assimetrica configurada via {@code application-dev.yml}.</li>
 *   <li><b>V2/V3:</b> Substituir o emissor por AWS Cognito — apenas trocar
 *       {@code issuer-uri} no {@code application-prod.yml}. Este Resource Server
 *       nao muda: continua validando JWT, apenas de um emissor diferente.</li>
 * </ul>
 *
 * <h3>RBAC por metodo</h3>
 * <p>{@link EnableMethodSecurity} habilita {@code @PreAuthorize} nos Controllers,
 * alinhado ao {@code x-required-roles} definido nas specs OpenAPI.</p>
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    private final TenantFilter tenantFilter;

    public SecurityConfig(TenantFilter tenantFilter) {
        this.tenantFilter = tenantFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            // Stateless: sem sessao HTTP — autenticacao exclusivamente por JWT
            .sessionManagement(session ->
                    session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            // CSRF: desabilitado para APIs REST stateless com JWT
            .csrf(AbstractHttpConfigurer::disable)

            // Autorizacao por rota
            .authorizeHttpRequests(auth -> auth
                    // Rotas publicas — sem token
                    .requestMatchers(HttpMethod.POST, "/api/v1/auth/login").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/v1/auth/mfa/verify").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/v1/auth/refresh").permitAll()
                    .requestMatchers("/actuator/health").permitAll()
                    .requestMatchers("/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()

                    // Toda rota autenticada — autorizacao fina via @PreAuthorize nos Controllers
                    .anyRequest().authenticated()
            )

            // Resource Server JWT: valida tokens assinados pelo emissor configurado no YAML.
            // MVP: emissor = propria app. Prod/V2: emissor = AWS Cognito.
            // Nenhuma mudanca de codigo necessaria para a migracao — apenas o issuer-uri no YAML.
            .oauth2ResourceServer(oauth2 -> oauth2
                    .jwt(jwt -> jwt.jwtAuthenticationConverter(
                            new com.vetremoto.config.VetRemotoJwtConverter()))
            )

            // TenantFilter executa APOS a validacao do JWT (Spring Security)
            // e ANTES dos controllers, para popular o TenantContext.
            .addFilterAfter(tenantFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
