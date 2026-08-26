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
     * Incrementa o contador da janela atual para {@code scope:identifier} e
     * informa se o limite foi excedido.
     */
    public Result checkAndIncrement(String scope, String identifier) {
        long currentWindow = System.currentTimeMillis() / (windowSeconds * 1000);
        String key = KEY_PREFIX + scope + ":" + identifier + ":" + currentWindow;

        Long count = redisTemplate.opsForValue().increment(key);
        if (count != null && count == 1L) {
            // Primeira requisicao desta janela — define o TTL para a janela expirar sozinha.
            redisTemplate.expire(key, Duration.ofSeconds(windowSeconds));
        }

        long used = count != null ? count : 0L;
        boolean allowed = used <= maxRequests;
        long retryAfterSeconds = windowSeconds - (System.currentTimeMillis() / 1000 % windowSeconds);
        return new Result(allowed, maxRequests, Math.max(used, 0), retryAfterSeconds);
    }

    public record Result(boolean allowed, long limit, long used, long retryAfterSeconds) {
    }
}
