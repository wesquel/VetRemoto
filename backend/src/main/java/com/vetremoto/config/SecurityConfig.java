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
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Configuracao de seguranca central da aplicacao VetRemoto.
 *
 * <h3>Estrategia de Auth (duas etapas)</h3>
 * <ul>
 *   <li><b>MVP:</b> JWT emitido e validado pela propria aplicacao (Spring Security).
 *       Par RSA-2048 gerado em memoria via {@link JwtConfig}.</li>
 *   <li><b>V2/V3:</b> Substituir o emissor por AWS Cognito — remover o bean
 *       {@link JwtConfig#jwtDecoder} e configurar {@code issuer-uri} no YAML.
 *       O Spring Boot auto-configura o decoder via JWKS do Cognito.
 *       Este {@link SecurityFilterChain} nao muda.</li>
 * </ul>
 *
 * <h3>RBAC por metodo</h3>
 * <p>{@link EnableMethodSecurity} habilita {@code @PreAuthorize} nos Controllers,
 * alinhado ao {@code x-required-roles} das specs OpenAPI.</p>
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    private final TenantFilter tenantFilter;
    private final JwtDecoder jwtDecoder;

    public SecurityConfig(TenantFilter tenantFilter, JwtDecoder jwtDecoder) {
        this.tenantFilter = tenantFilter;
        this.jwtDecoder = jwtDecoder;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .sessionManagement(session ->
                    session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(AbstractHttpConfigurer::disable)
            .authorizeHttpRequests(auth -> auth
                    .requestMatchers(HttpMethod.POST, "/api/v1/auth/login").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/v1/auth/mfa/verify").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/v1/auth/refresh").permitAll()
                    .requestMatchers("/actuator/health").permitAll()
                    .requestMatchers("/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                    .anyRequest().authenticated()
            )
            // Resource Server com decoder customizado (RSA em memoria no MVP).
            // Para migrar para Cognito: remover jwtDecoder() em JwtConfig e
            // configurar spring.security.oauth2.resourceserver.jwt.issuer-uri no YAML.
            .oauth2ResourceServer(oauth2 -> oauth2
                    .jwt(jwt -> jwt
                            .decoder(jwtDecoder)
                            .jwtAuthenticationConverter(new VetRemotoJwtConverter()))
            )
            // TenantFilter deve rodar DEPOIS que o JWT e efetivamente autenticado.
            // Este Resource Server usa BearerTokenAuthenticationFilter (nao
            // UsernamePasswordAuthenticationFilter) para autenticar — encadear apos
            // este ultimo fazia o TenantFilter executar ANTES da autenticacao,
            // deixando o TenantContext sempre vazio em toda rota protegida.
            .addFilterAfter(tenantFilter, BearerTokenAuthenticationFilter.class);

        return http.build();
    }
}
