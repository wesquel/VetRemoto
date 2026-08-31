package com.vetremoto;

import com.vetremoto.identity.service.RefreshTokenService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Testes de integracao (Redis real) do {@link RefreshTokenService}.
 *
 * <p>{@code AuthSecurityTest} ja cobre, via HTTP, a rotacao normal e a revogacao de
 * familia inteira em caso de reuso. Esta classe vai mais fundo, direto no servico e
 * no Redis: hashing do token armazenado (nunca o valor em claro), TTL, e as bordas
 * de {@code revokeToken}/{@code revokeAllForUser} que o fluxo HTTP nao alcanca
 * facilmente -- revogar um token que ja nao existe, revogar todos de um usuario
 * que nunca teve nenhum.</p>
 */
class RefreshTokenServiceTest extends AbstractIntegrationTest {

    private static final String KEY_PREFIX = "vetremoto:refresh:";
    private static final String BY_USER_KEY_PREFIX = "vetremoto:refresh:byuser:";

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private StringRedisTemplate redisTemplate;

    @Test
    void createRefreshToken_thenValidateAndRevoke_returnsMatchingUserTenantAndFamily() {
        UUID userId = UUID.randomUUID();
        UUID tenantId = UUID.randomUUID();

        String rawToken = refreshTokenService.createRefreshToken(userId, tenantId);
        Optional<RefreshTokenService.RefreshTokenData> data = refreshTokenService.validateAndRevoke(rawToken);

        assertThat(data).isPresent();
        assertThat(data.get().userId()).isEqualTo(userId);
        assertThat(data.get().tenantId()).isEqualTo(tenantId);
        assertThat(data.get().familyId()).isNotNull();
    }

    @Test
    void createRefreshToken_withNullTenant_roundTripsAsGlobalScope() {
        UUID userId = UUID.randomUUID();

        String rawToken = refreshTokenService.createRefreshToken(userId, null);
        Optional<RefreshTokenService.RefreshTokenData> data = refreshTokenService.validateAndRevoke(rawToken);

        assertThat(data).isPresent();
        assertThat(data.get().tenantId()).isNull();
    }

    @Test
    void createRefreshToken_storesSha256HashInRedis_neverThePlainToken() {
        UUID userId = UUID.randomUUID();
        String rawToken = refreshTokenService.createRefreshToken(userId, UUID.randomUUID());

        // O valor em claro NUNCA deve existir como chave no Redis.
        assertThat(redisTemplate.hasKey(KEY_PREFIX + rawToken)).isFalse();

        // O hash SHA-256 do token, sim.
        String expectedHash = sha256(rawToken);
        assertThat(redisTemplate.hasKey(KEY_PREFIX + expectedHash)).isTrue();
    }

    @Test
    void createRefreshToken_setsTtlCloseToConfiguredExpiration() {
        UUID userId = UUID.randomUUID();
        String rawToken = refreshTokenService.createRefreshToken(userId, UUID.randomUUID());

        Long ttl = redisTemplate.getExpire(KEY_PREFIX + sha256(rawToken), TimeUnit.SECONDS);

        assertThat(ttl).isNotNull().isPositive();
        // Default de application-test.yml (ou o application.yml, se nao houver override) --
        // apenas garantimos que um TTL de verdade foi setado, com uma margem generosa.
        assertThat(ttl).isLessThanOrEqualTo(java.time.Duration.ofDays(8).toSeconds());
    }

    @Test
    void validateAndRevoke_consumesTokenOnce_secondUseIsRejected() {
        String rawToken = refreshTokenService.createRefreshToken(UUID.randomUUID(), UUID.randomUUID());

        assertThat(refreshTokenService.validateAndRevoke(rawToken)).isPresent();
        assertThat(refreshTokenService.validateAndRevoke(rawToken)).isEmpty();
    }

    @Test
    void validateAndRevoke_reuseOfConsumedToken_revokesEntireFamilyIncludingTheRotatedOne() {
        UUID userId = UUID.randomUUID();
        UUID tenantId = UUID.randomUUID();
        UUID familyId = UUID.randomUUID();

        String tokenA = refreshTokenService.createRefreshToken(userId, tenantId, familyId);
        // Rotaciona: tokenA e consumido, tokenB nasce na mesma familia.
        Optional<RefreshTokenService.RefreshTokenData> rotated = refreshTokenService.validateAndRevoke(tokenA);
        assertThat(rotated).isPresent();
        String tokenB = refreshTokenService.createRefreshToken(userId, tenantId, rotated.get().familyId());

        // Reuso do tokenA (ja consumido) -- sinal de roubo, revoga a familia inteira.
        assertThat(refreshTokenService.validateAndRevoke(tokenA)).isEmpty();

        // tokenB, apesar de nunca ter sido usado, tambem para de funcionar.
        assertThat(refreshTokenService.validateAndRevoke(tokenB)).isEmpty();
    }

    @Test
    void validateAndRevoke_unknownToken_returnsEmptyWithoutThrowing() {
        assertThat(refreshTokenService.validateAndRevoke("nao-existe-" + UUID.randomUUID())).isEmpty();
    }

    @Test
    void revokeToken_existingToken_removesItFromRedis() {
        UUID userId = UUID.randomUUID();
        String rawToken = refreshTokenService.createRefreshToken(userId, UUID.randomUUID());

        refreshTokenService.revokeToken(rawToken);

        assertThat(redisTemplate.hasKey(KEY_PREFIX + sha256(rawToken))).isFalse();
        // Revogado -- nao pode mais ser usado para renovar.
        assertThat(refreshTokenService.validateAndRevoke(rawToken)).isEmpty();
    }

    @Test
    void revokeToken_alreadyRevokedOrUnknownToken_isANoOp_doesNotThrow() {
        String rawToken = "token-que-nunca-existiu-" + UUID.randomUUID();

        // Nao deve lancar -- e o caminho de "logout de uma sessao ja expirada/revogada".
        refreshTokenService.revokeToken(rawToken);
        refreshTokenService.revokeToken(rawToken);
    }

    @Test
    void revokeToken_removesTokenFromUsersByUserSet() {
        UUID userId = UUID.randomUUID();
        String rawToken = refreshTokenService.createRefreshToken(userId, UUID.randomUUID());
        String hash = sha256(rawToken);

        assertThat(redisTemplate.opsForSet().isMember(BY_USER_KEY_PREFIX + userId, hash)).isTrue();

        refreshTokenService.revokeToken(rawToken);

        assertThat(redisTemplate.opsForSet().isMember(BY_USER_KEY_PREFIX + userId, hash)).isFalse();
    }

    @Test
    void revokeAllForUser_withNoTokensEver_isANoOp_doesNotThrow() {
        UUID userWithNoSessions = UUID.randomUUID();

        refreshTokenService.revokeAllForUser(userWithNoSessions);
    }

    @Test
    void revokeAllForUser_revokesEveryFamilyForThatUser_butNotOtherUsers() {
        UUID userId = UUID.randomUUID();
        UUID otherUserId = UUID.randomUUID();
        UUID tenantId = UUID.randomUUID();

        String sessionOne = refreshTokenService.createRefreshToken(userId, tenantId);
        String sessionTwo = refreshTokenService.createRefreshToken(userId, tenantId);
        String otherUserSession = refreshTokenService.createRefreshToken(otherUserId, tenantId);

        refreshTokenService.revokeAllForUser(userId);

        assertThat(refreshTokenService.validateAndRevoke(sessionOne)).isEmpty();
        assertThat(refreshTokenService.validateAndRevoke(sessionTwo)).isEmpty();
        // Outro usuario nao e afetado.
        assertThat(refreshTokenService.validateAndRevoke(otherUserSession)).isPresent();
    }

    @Test
    void revokeAllForUser_clearsTheByUserIndexSet() {
        UUID userId = UUID.randomUUID();
        refreshTokenService.createRefreshToken(userId, UUID.randomUUID());

        refreshTokenService.revokeAllForUser(userId);

        assertThat(redisTemplate.hasKey(BY_USER_KEY_PREFIX + userId)).isFalse();
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private String sha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes());
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
