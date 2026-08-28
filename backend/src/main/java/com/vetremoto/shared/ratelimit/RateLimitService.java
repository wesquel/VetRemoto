package com.vetremoto.shared.ratelimit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

/**
 * Rate limiting via Redis — contador de janela fixa ({@code INCR} + {@code EXPIRE}).
 *
 * <p>Preferido a Bucket4j + seu modulo de integracao Redis (proxy manager, codec
 * especifico do cliente Redis) por ter muito menos superficie nova para o mesmo
 * objetivo do roadmap: limite configuravel por rota, aplicado por IP e por ator
 * autenticado. Padrao equivalente ao usado por APIs como a do GitHub.</p>
 *
 * <h3>Formato da chave Redis</h3>
 * <pre>vetremoto:ratelimit:{escopo}:{identificador}:{janelaAtual}</pre>
 */
@Service
public class RateLimitService {

    private static final String KEY_PREFIX = "vetremoto:ratelimit:";

    private final StringRedisTemplate redisTemplate;

    @Value("${vetremoto.ratelimit.max-requests:100}")
    private long maxRequests;

    @Value("${vetremoto.ratelimit.window-seconds:60}")
    private long windowSeconds;

    public RateLimitService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    /**
     * Incrementa o contador da janela atual para {@code scope:identifier}, usando o
     * limite/janela padrao da API, e informa se o limite foi excedido.
     */
    public Result checkAndIncrement(String scope, String identifier) {
        return checkAndIncrement(scope, identifier, maxRequests, windowSeconds);
    }

    /**
     * Mesma logica de {@link #checkAndIncrement(String, String)}, mas com limite/janela
     * proprios — usado por rotas que precisam de um limite diferente do padrao da API
     * (ex.: {@code /auth/login}, bem mais restrito que o resto).
     */
    public Result checkAndIncrement(String scope, String identifier, long scopedMaxRequests, long scopedWindowSeconds) {
        long currentWindow = System.currentTimeMillis() / (scopedWindowSeconds * 1000);
        String key = KEY_PREFIX + scope + ":" + identifier + ":" + currentWindow;

        Long count = redisTemplate.opsForValue().increment(key);
        if (count != null && count == 1L) {
            // Primeira requisicao desta janela — define o TTL para a janela expirar sozinha.
            redisTemplate.expire(key, Duration.ofSeconds(scopedWindowSeconds));
        }

        long used = count != null ? count : 0L;
        boolean allowed = used <= scopedMaxRequests;
        long retryAfterSeconds = scopedWindowSeconds - (System.currentTimeMillis() / 1000 % scopedWindowSeconds);
        return new Result(allowed, scopedMaxRequests, Math.max(used, 0), retryAfterSeconds);
    }

    public record Result(boolean allowed, long limit, long used, long retryAfterSeconds) {
    }
}
