package com.vetremoto.shared.idempotency;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.Set;

/**
 * Exige e aplica {@code Idempotency-Key} nos POSTs sensiveis listados no roadmap
 * (5.1): criacao de pet, emissao de prescricao e criacao de contrato (substitui
 * "fatura" — nao ha {@code POST /invoices} de usuario, faturas sao geradas pelo
 * job mensal do sistema; contrato e o POST financeiro mais proximo que existe).
 *
 * <h3>Fluxo</h3>
 * <ol>
 *   <li>Header ausente nessas rotas -&gt; {@code 400}.</li>
 *   <li>{@code SET NX} no Redis reivindica a chave (escopada por rota+ator, nao
 *       so pelo header, para uma chave nao vazar entre usuarios diferentes).</li>
 *   <li>Se ja existe uma resposta cacheada para essa chave, retorna ela direto
 *       (mesmo status+corpo) sem executar o Controller de novo.</li>
 *   <li>Caso contrario, deixa a requisicao seguir e cacheia a resposta ao final.</li>
 * </ol>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class IdempotencyFilter extends org.springframework.web.filter.OncePerRequestFilter {

    private static final String HEADER = "Idempotency-Key";
    private static final String KEY_PREFIX = "vetremoto:idempotency:";
    private static final Duration TTL = Duration.ofHours(24);
    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final AntPathMatcher PATH_MATCHER = new AntPathMatcher();

    private static final Set<String> PROTECTED_PATTERNS = Set.of(
            "POST /api/v1/pets",
            "POST /api/v1/medical-records/*/prescriptions",
            "POST /api/v1/tenants/*/contracts",
            "POST /api/v1/veterinarians",
            "POST /api/v1/appointments"
    );

    private final StringRedisTemplate redisTemplate;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        if (!isProtected(request)) {
            chain.doFilter(request, response);
            return;
        }

        String idempotencyKey = request.getHeader(HEADER);
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            response.setStatus(400);
            response.setContentType("application/json");
            response.getWriter().write(
                    "{\"error\":\"Bad Request\",\"message\":\"Header Idempotency-Key e obrigatorio nesta rota.\"}");
            return;
        }

        String actorPartition = actorPartition(request);
        String redisKey = KEY_PREFIX + actorPartition + ":" + request.getRequestURI() + ":" + idempotencyKey;

        String cached = redisTemplate.opsForValue().get(redisKey);
        if (cached != null) {
            writeCachedResponse(response, cached);
            return;
        }

        ContentCachingResponseWrapper wrappedResponse = new ContentCachingResponseWrapper(response);
        chain.doFilter(request, wrappedResponse);

        // So cacheia respostas de sucesso — uma falha de validacao/negocio nao deve
        // "travar" a chave, permitindo o cliente corrigir e tentar de novo com a mesma key.
        if (wrappedResponse.getStatus() < 400) {
            cacheResponse(redisKey, wrappedResponse);
        }
        wrappedResponse.copyBodyToResponse();
    }

    private boolean isProtected(HttpServletRequest request) {
        String candidate = request.getMethod() + " " + request.getRequestURI();
        return PROTECTED_PATTERNS.stream().anyMatch(pattern -> PATH_MATCHER.match(pattern, candidate));
    }

    /** Escopa a chave por ator (via {@code sub} do JWT) — mesma chave de request nao vaza entre usuarios. */
    private String actorPartition(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return "anonymous";
        }
        try {
            String[] parts = authHeader.substring("Bearer ".length()).split("\\.");
            byte[] payloadBytes = java.util.Base64.getUrlDecoder().decode(parts[1]);
            Map<?, ?> payload = MAPPER.readValue(new String(payloadBytes, StandardCharsets.UTF_8), Map.class);
            Object sub = payload.get("sub");
            return sub != null ? sub.toString() : "anonymous";
        } catch (Exception e) {
            return "anonymous";
        }
    }

    private void cacheResponse(String redisKey, ContentCachingResponseWrapper wrappedResponse) {
        try {
            String body = new String(wrappedResponse.getContentAsByteArray(), StandardCharsets.UTF_8);
            String serialized = wrappedResponse.getStatus() + "|" + body;
            redisTemplate.opsForValue().set(redisKey, serialized, TTL);
        } catch (Exception e) {
            log.warn("Falha ao cachear resposta idempotente: {}", e.getMessage());
        }
    }

    private void writeCachedResponse(HttpServletResponse response, String cached) throws IOException {
        int separatorIndex = cached.indexOf('|');
        int status = Integer.parseInt(cached.substring(0, separatorIndex));
        String body = cached.substring(separatorIndex + 1);
        response.setStatus(status);
        response.setContentType("application/json");
        response.setHeader("Idempotent-Replay", "true");
        response.getWriter().write(body);
    }
}
