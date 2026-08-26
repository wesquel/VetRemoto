package com.vetremoto.shared.ratelimit;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

/**
 * Rate limiting global por IP e, quando autenticado, por ator (claim {@code sub}
 * do JWT) — roda ANTES da autenticacao do Spring Security (ver {@code SecurityConfig}),
 * entao protege inclusive {@code /auth/login} contra brute force.
 *
 * <p>A leitura do {@code sub} aqui e apenas para particionar o contador de rate
 * limit — nao e uma decisao de seguranca (o JWT ainda sera validado normalmente
 * mais adiante na cadeia). Por isso o payload e lido sem verificar assinatura;
 * na pior hipotese um token forjado so afeta a propria partição de rate limit.</p>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class RateLimitFilter extends OncePerRequestFilter {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final RateLimitService rateLimitService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        String ip = clientIp(request);
        RateLimitService.Result ipResult = rateLimitService.checkAndIncrement("ip", ip);
        if (!ipResult.allowed()) {
            respondTooManyRequests(response, ipResult);
            return;
        }

        String actorId = extractSubjectClaim(request);
        if (actorId != null) {
            RateLimitService.Result actorResult = rateLimitService.checkAndIncrement("actor", actorId);
            if (!actorResult.allowed()) {
                respondTooManyRequests(response, actorResult);
                return;
            }
        }

        chain.doFilter(request, response);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getRequestURI().startsWith("/actuator/health");
    }

    private void respondTooManyRequests(HttpServletResponse response, RateLimitService.Result result)
            throws IOException {
        response.setStatus(429);
        response.setHeader("Retry-After", String.valueOf(result.retryAfterSeconds()));
        response.setContentType("application/json");
        response.getWriter().write("""
                {"error":"Too Many Requests","message":"Limite de %d requisicoes excedido. Tente novamente em %d segundos."}
                """.formatted(result.limit(), result.retryAfterSeconds()).trim());
    }

    private String clientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private String extractSubjectClaim(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        try {
            String token = authHeader.substring("Bearer ".length());
            String[] parts = token.split("\\.");
            if (parts.length < 2) {
                return null;
            }
            byte[] payloadBytes = Base64.getUrlDecoder().decode(parts[1]);
            Map<?, ?> payload = MAPPER.readValue(new String(payloadBytes, StandardCharsets.UTF_8), Map.class);
            Object sub = payload.get("sub");
            return sub != null ? sub.toString() : null;
        } catch (Exception e) {
            log.trace("Nao foi possivel extrair 'sub' do JWT para rate limit (token malformado): {}", e.getMessage());
            return null;
        }
    }
}
