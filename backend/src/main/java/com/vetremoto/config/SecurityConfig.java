package com.vetremoto.config;

import com.vetremoto.shared.idempotency.IdempotencyFilter;
import com.vetremoto.shared.pageable.SortParamNormalizationFilter;
import com.vetremoto.shared.ratelimit.RateLimitFilter;
import com.vetremoto.shared.tenant.TenantFilter;
import org.springframework.beans.factory.annotation.Value;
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
import org.springframework.security.web.firewall.HttpFirewall;
import org.springframework.security.web.firewall.StrictHttpFirewall;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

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
    private final RateLimitFilter rateLimitFilter;
    private final IdempotencyFilter idempotencyFilter;
    private final SortParamNormalizationFilter sortParamNormalizationFilter;
    private final JwtDecoder jwtDecoder;

    @Value("${vetremoto.cors.allowed-origins:}")
    private String allowedOriginsRaw;

    public SecurityConfig(TenantFilter tenantFilter, RateLimitFilter rateLimitFilter,
                           IdempotencyFilter idempotencyFilter, SortParamNormalizationFilter sortParamNormalizationFilter,
                           JwtDecoder jwtDecoder) {
        this.tenantFilter = tenantFilter;
        this.rateLimitFilter = rateLimitFilter;
        this.idempotencyFilter = idempotencyFilter;
        this.sortParamNormalizationFilter = sortParamNormalizationFilter;
        this.jwtDecoder = jwtDecoder;
    }

    /**
     * CORS — sem isso, nenhum frontend rodando em outra origem (ex.: Angular dev
     * server em {@code localhost:4200}) consegue chamar a API: o navegador bloqueia
     * a requisicao antes mesmo dela sair (preflight {@code OPTIONS} falha).
     *
     * <p>Origens permitidas vem de {@code vetremoto.cors.allowed-origins}
     * (lista separada por virgula) — {@code application-dev.yml} libera o dev
     * server local; producao exige a variavel de ambiente {@code CORS_ALLOWED_ORIGINS}
     * (nunca hardcoded, nunca wildcard {@code *} — este app usa Bearer token, nao
     * cookie, mas um wildcard ainda exporia a API a chamadas de qualquer site).</p>
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        List<String> allowedOrigins = java.util.Arrays.stream(allowedOriginsRaw.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();

        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(allowedOrigins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of(
                "Authorization", "Content-Type", "Idempotency-Key", "X-Request-Id"));
        // Headers customizados que o frontend precisa LER da resposta — por padrao
        // o navegador so expoe um punhado de headers "simples" ao JS.
        configuration.setExposedHeaders(List.of("X-Request-Id", "Retry-After", "Idempotent-Replay"));
        configuration.setAllowCredentials(false); // sem cookies — tokens vao no body/header, nao em cookie

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    /**
     * Explicita o {@link StrictHttpFirewall} (na pratica ja e o default do Spring
     * Security) — rejeita URLs/headers malformados (barras codificadas, {@code ..}
     * em segmentos de path, etc.) antes mesmo de chegar aos filtros da aplicacao.
     */
    @Bean
    public HttpFirewall httpFirewall() {
        StrictHttpFirewall firewall = new StrictHttpFirewall();
        firewall.setAllowUrlEncodedSlash(false);
        firewall.setAllowUrlEncodedDoubleSlash(false);
        firewall.setAllowBackSlash(false);
        firewall.setAllowUrlEncodedPercent(false);
        return firewall;
    }

    @Bean
    public org.springframework.security.config.annotation.web.configuration.WebSecurityCustomizer webSecurityCustomizer(
            HttpFirewall firewall) {
        return web -> web.httpFirewall(firewall);
    }

    /**
     * Content-Security-Policy nao tem default no Spring Security (diferente de
     * X-Frame-Options/X-Content-Type-Options/HSTS, que ja vem ativos por padrao mesmo
     * sem chamar {@code .headers(...)} explicitamente). A API e majoritariamente JSON
     * (nao renderiza HTML de usuario), mas {@code /swagger-ui/**} e servido por este
     * mesmo backend (springdoc) e roda no navegador de verdade — a policy abaixo
     * precisa liberar o suficiente pra ele continuar funcionando: {@code 'unsafe-inline'}
     * em script/style porque a pagina padrao do Swagger UI usa um {@code <script>}
     * inline pra inicializar o {@code SwaggerUIBundle}. Verificado manualmente que
     * {@code /swagger-ui/index.html} continua carregando com esta policy.
     */
    private static final String CONTENT_SECURITY_POLICY = String.join("; ",
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline'",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data:",
            "font-src 'self' data:",
            "connect-src 'self'",
            "object-src 'none'",
            "base-uri 'self'",
            "frame-ancestors 'none'");

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, CorsConfigurationSource corsConfigurationSource)
            throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource))
            .sessionManagement(session ->
                    session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(AbstractHttpConfigurer::disable)
            .headers(headers -> headers
                    .contentSecurityPolicy(csp -> csp.policyDirectives(CONTENT_SECURITY_POLICY)))
            .authorizeHttpRequests(auth -> auth
                    // Preflight OPTIONS nunca carrega Authorization — sem isso, mesmo
                    // com CORS configurado, o navegador veria o preflight ser barrado
                    // pela regra "anyRequest().authenticated()" mais abaixo.
                    .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/v1/auth/login").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/v1/auth/mfa/verify").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/v1/auth/refresh").permitAll()
                    .requestMatchers("/actuator/health").permitAll()
                    .requestMatchers("/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                    // Sem JWT de propósito — <img src>/<a href> não mandam header
                    // Authorization; a autorização é a assinatura HMAC + expiração
                    // da própria URL (LocalFileSigningService), igual uma URL
                    // pré-assinada do S3 real também não exige sessão.
                    .requestMatchers(HttpMethod.GET, "/api/v1/files/**").permitAll()
                    // /actuator/metrics e /actuator/prometheus expoem dados operacionais
                    // sensiveis (volumetria por tenant, etc.) — mesmo publico de /audit-logs.
                    .requestMatchers("/actuator/metrics/**", "/actuator/prometheus")
                        .hasAnyRole("auditor", "platform_admin")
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
            .addFilterAfter(tenantFilter, BearerTokenAuthenticationFilter.class)
            // RateLimitFilter roda ANTES da autenticacao — protege ate /auth/login
            // contra brute force, nao so rotas ja autenticadas.
            .addFilterBefore(rateLimitFilter, BearerTokenAuthenticationFilter.class)
            // Nao depende de autenticacao/tenant — so reescreve o parametro `sort`
            // antes de qualquer coisa, incluindo em rotas publicas paginadas.
            .addFilterBefore(sortParamNormalizationFilter, RateLimitFilter.class)
            // Depois do TenantFilter: envolve o restante da cadeia (Controller
            // incluido) para poder cachear a resposta inteira nos POSTs sensiveis.
            .addFilterAfter(idempotencyFilter, TenantFilter.class);

        return http.build();
    }
}
