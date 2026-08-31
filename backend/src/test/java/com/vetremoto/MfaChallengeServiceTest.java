package com.vetremoto;

import com.vetremoto.identity.service.MfaChallengeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Testes de integracao (Redis real via Testcontainers) do {@link MfaChallengeService} —
 * ate aqui a unica peca de MFA sem NENHUMA cobertura, nem indireta: nada em
 * {@code AuthSecurityTest} exercita o fluxo de segunda etapa do login.
 *
 * <p>Cobre exclusivamente a responsabilidade da classe (armazenar/consumir o desafio
 * opaco no Redis, uso unico, TTL). A validacao do codigo TOTP em si acontece em
 * {@link com.vetremoto.identity.service.AuthService} — coberta em
 * {@code AuthServiceMfaTest}.</p>
 */
class MfaChallengeServiceTest extends AbstractIntegrationTest {

    private static final String KEY_PREFIX = "vetremoto:mfa-challenge:";

    @Autowired
    private MfaChallengeService mfaChallengeService;

    @Autowired
    private StringRedisTemplate redisTemplate;

    @Test
    void createChallenge_thenConsume_returnsSameUserAndTenant() {
        UUID userId = UUID.randomUUID();
        UUID tenantId = UUID.randomUUID();

        String challengeId = mfaChallengeService.createChallenge(userId, tenantId);
        assertThat(challengeId).startsWith("mfa-");

        Optional<MfaChallengeService.ChallengeData> data = mfaChallengeService.consumeChallenge(challengeId);

        assertThat(data).isPresent();
        assertThat(data.get().userId()).isEqualTo(userId);
        assertThat(data.get().tenantId()).isEqualTo(tenantId);
    }

    @Test
    void createChallenge_withNullTenant_roundTripsAsGlobalScope() {
        UUID userId = UUID.randomUUID();

        String challengeId = mfaChallengeService.createChallenge(userId, null);
        Optional<MfaChallengeService.ChallengeData> data = mfaChallengeService.consumeChallenge(challengeId);

        assertThat(data).isPresent();
        assertThat(data.get().userId()).isEqualTo(userId);
        assertThat(data.get().tenantId()).isNull();
    }

    @Test
    void consumeChallenge_isSingleUse_secondConsumeReturnsEmpty() {
        String challengeId = mfaChallengeService.createChallenge(UUID.randomUUID(), UUID.randomUUID());

        assertThat(mfaChallengeService.consumeChallenge(challengeId)).isPresent();
        // Reuso do mesmo challengeId (ex.: replay de um request antigo) — ja foi apagado do Redis.
        assertThat(mfaChallengeService.consumeChallenge(challengeId)).isEmpty();
    }

    @Test
    void consumeChallenge_unknownId_returnsEmpty() {
        assertThat(mfaChallengeService.consumeChallenge("mfa-" + UUID.randomUUID())).isEmpty();
    }

    @Test
    void consumeChallenge_garbageId_returnsEmptyWithoutThrowing() {
        assertThat(mfaChallengeService.consumeChallenge("nao-existe-nem-e-uuid")).isEmpty();
    }

    @Test
    void createChallenge_setsRedisKeyWithFiveMinuteTtl() {
        UUID userId = UUID.randomUUID();
        String challengeId = mfaChallengeService.createChallenge(userId, UUID.randomUUID());

        Long ttlSeconds = redisTemplate.getExpire(KEY_PREFIX + challengeId, java.util.concurrent.TimeUnit.SECONDS);

        assertThat(ttlSeconds).isNotNull();
        // TTL cheio e 5 minutos (300s) — margem generosa para o tempo de execucao do teste.
        assertThat(ttlSeconds).isPositive().isLessThanOrEqualTo(Duration.ofMinutes(5).toSeconds());
        assertThat(ttlSeconds).isGreaterThan(Duration.ofMinutes(4).toSeconds());
    }

    @Test
    void twoChallengesForSameUser_areIndependent_consumingOneDoesNotAffectTheOther() {
        UUID userId = UUID.randomUUID();
        UUID tenantId = UUID.randomUUID();

        String challengeOne = mfaChallengeService.createChallenge(userId, tenantId);
        String challengeTwo = mfaChallengeService.createChallenge(userId, tenantId);
        assertThat(challengeOne).isNotEqualTo(challengeTwo);

        assertThat(mfaChallengeService.consumeChallenge(challengeOne)).isPresent();
        // O segundo desafio, independente, ainda deve ser valido.
        assertThat(mfaChallengeService.consumeChallenge(challengeTwo)).isPresent();
    }
}
