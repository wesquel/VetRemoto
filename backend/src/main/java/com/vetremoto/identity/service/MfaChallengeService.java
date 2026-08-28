package com.vetremoto.identity.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;

/**
 * Desafios de MFA (segunda etapa do login) armazenados no Redis — mesmo
 * design de {@link RefreshTokenService}: valor opaco entregue ao cliente,
 * TTL curto, consumo unico (apagado ao validar).
 *
 * <h3>Formato da chave Redis</h3>
 * <pre>
 * vetremoto:mfa-challenge:{challengeId}  ->  {userId}:{tenantId}
 * </pre>
 *
 * <p>Diferente do refresh token, a chave aqui e o proprio {@code challengeId}
 * (nao um hash) — ele sozinho nao concede acesso: o login so completa com um
 * codigo OTP valido apresentado junto em {@code POST /auth/mfa/verify}.</p>
 */
@Slf4j
@Service
public class MfaChallengeService {

    private static final String KEY_PREFIX = "vetremoto:mfa-challenge:";
    private static final Duration CHALLENGE_TTL = Duration.ofMinutes(5);

    private final StringRedisTemplate redisTemplate;

    public MfaChallengeService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public String createChallenge(UUID userId, UUID tenantId) {
        String challengeId = "mfa-" + UUID.randomUUID();
        String value = userId + ":" + (tenantId != null ? tenantId : "global");

        redisTemplate.opsForValue().set(KEY_PREFIX + challengeId, value, CHALLENGE_TTL);
        log.debug("Desafio MFA criado para userId={}", userId);
        return challengeId;
    }

    /** Valida e consome o desafio (uso unico). */
    public Optional<ChallengeData> consumeChallenge(String challengeId) {
        String key = KEY_PREFIX + challengeId;
        String stored = redisTemplate.opsForValue().get(key);
        if (stored == null) {
            log.warn("Desafio MFA invalido ou expirado.");
            return Optional.empty();
        }

        redisTemplate.delete(key);

        String[] parts = stored.split(":");
        UUID userId = UUID.fromString(parts[0]);
        UUID tenantId = "global".equals(parts[1]) ? null : UUID.fromString(parts[1]);
        return Optional.of(new ChallengeData(userId, tenantId));
    }

    public record ChallengeData(UUID userId, UUID tenantId) {}
}
