package com.vetremoto.identity.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

/**
 * Bloqueio temporario de conta apos tentativas de login invalidas — mesmo design
 * Redis-puro de {@link MfaChallengeService} (sem migration, autolimpa pelo TTL).
 *
 * <p>Distinto do {@code RateLimitFilter} generico (por IP/ator, compartilhado com
 * toda a API): este contador e por conta (email+escopo de tenant), protegendo
 * contra um atacante que tenta poucas senhas por conta a partir de muitos IPs.</p>
 *
 * <h3>Formato das chaves Redis</h3>
 * <pre>
 * vetremoto:login-lockout:{email}:{tenantOuGlobal}  -> contador (INCR + EXPIRE)
 * vetremoto:login-lock:{email}:{tenantOuGlobal}      -> flag de bloqueio (TTL = duracao do bloqueio)
 * </pre>
 *
 * <p><b>Nao mexe em {@code User.status}</b> — esse enum e admin-controlado e
 * persistido; bloqueio por tentativas e efemero e autolimpa sozinho.</p>
 */
@Slf4j
@Service
public class LoginLockoutService {

    private static final String ATTEMPTS_KEY_PREFIX = "vetremoto:login-lockout:";
    private static final String LOCK_KEY_PREFIX = "vetremoto:login-lock:";
    private static final int MAX_ATTEMPTS = 5;
    private static final Duration ATTEMPTS_WINDOW = Duration.ofMinutes(15);
    private static final Duration LOCK_DURATION = Duration.ofMinutes(15);

    private final StringRedisTemplate redisTemplate;

    public LoginLockoutService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public boolean isLocked(String email, String tenantScope) {
        return Boolean.TRUE.equals(redisTemplate.hasKey(LOCK_KEY_PREFIX + key(email, tenantScope)));
    }

    /** Registra uma tentativa invalida; bloqueia a conta se atingir o limite. */
    public void registerFailure(String email, String tenantScope) {
        String attemptsKey = ATTEMPTS_KEY_PREFIX + key(email, tenantScope);
        Long count = redisTemplate.opsForValue().increment(attemptsKey);
        if (count != null && count == 1L) {
            redisTemplate.expire(attemptsKey, ATTEMPTS_WINDOW);
        }
        if (count != null && count >= MAX_ATTEMPTS) {
            redisTemplate.opsForValue().set(LOCK_KEY_PREFIX + key(email, tenantScope), "locked", LOCK_DURATION);
            log.warn("Conta bloqueada temporariamente por tentativas de login invalidas: {}", email);
        }
    }

    /** Zera o contador apos um login bem-sucedido. */
    public void clearFailures(String email, String tenantScope) {
        redisTemplate.delete(ATTEMPTS_KEY_PREFIX + key(email, tenantScope));
    }

    private String key(String email, String tenantScope) {
        return email.toLowerCase() + ":" + tenantScope;
    }
}
