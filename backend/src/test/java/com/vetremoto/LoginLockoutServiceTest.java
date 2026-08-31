package com.vetremoto;

import com.vetremoto.identity.service.LoginLockoutService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Testes de integracao (Redis real) do {@link LoginLockoutService}.
 *
 * <p>{@code AuthSecurityTest} ja cobre o comportamento observavel via HTTP
 * (bloqueia na 6a tentativa, senha certa nunca bloqueia). Esta classe vai mais
 * fundo, direto no Redis: contagem exata, TTL das chaves, formato de chave por
 * email+tenant (isolamento entre tenants/escopos), e {@code clearFailures}
 * realmente zerando o estado (nao so "parando de incrementar").</p>
 */
class LoginLockoutServiceTest extends AbstractIntegrationTest {

    private static final String ATTEMPTS_KEY_PREFIX = "vetremoto:login-lockout:";
    private static final String LOCK_KEY_PREFIX = "vetremoto:login-lock:";

    @Autowired
    private LoginLockoutService loginLockoutService;

    @Autowired
    private StringRedisTemplate redisTemplate;

    @Test
    void isLocked_forFreshAccount_isFalse() {
        String email = uniqueEmail();
        assertThat(loginLockoutService.isLocked(email, "tenant-a")).isFalse();
    }

    @Test
    void registerFailure_belowThreshold_doesNotLock() {
        String email = uniqueEmail();
        for (int i = 0; i < 4; i++) {
            loginLockoutService.registerFailure(email, "tenant-a");
        }
        assertThat(loginLockoutService.isLocked(email, "tenant-a")).isFalse();
    }

    @Test
    void registerFailure_reachingFive_locksAccount() {
        String email = uniqueEmail();
        for (int i = 0; i < 5; i++) {
            loginLockoutService.registerFailure(email, "tenant-a");
        }
        assertThat(loginLockoutService.isLocked(email, "tenant-a")).isTrue();
    }

    @Test
    void registerFailure_pastThreshold_staysLocked() {
        String email = uniqueEmail();
        for (int i = 0; i < 8; i++) {
            loginLockoutService.registerFailure(email, "tenant-a");
        }
        assertThat(loginLockoutService.isLocked(email, "tenant-a")).isTrue();
    }

    @Test
    void clearFailures_resetsCounterCompletely_notJustBelowThreshold() {
        String email = uniqueEmail();
        for (int i = 0; i < 4; i++) {
            loginLockoutService.registerFailure(email, "tenant-a");
        }

        loginLockoutService.clearFailures(email, "tenant-a");

        assertThat(redisTemplate.hasKey(ATTEMPTS_KEY_PREFIX + email.toLowerCase() + ":tenant-a")).isFalse();

        // Depois de limpo, precisa de 5 NOVAS falhas para bloquear -- nao 1 (o que
        // aconteceria se clearFailures so tivesse "descontado" em vez de zerado).
        for (int i = 0; i < 4; i++) {
            loginLockoutService.registerFailure(email, "tenant-a");
        }
        assertThat(loginLockoutService.isLocked(email, "tenant-a")).isFalse();

        loginLockoutService.registerFailure(email, "tenant-a");
        assertThat(loginLockoutService.isLocked(email, "tenant-a")).isTrue();
    }

    @Test
    void clearFailures_doesNotUnlockAnAlreadyLockedAccount() {
        // A intencao de clearFailures e "resetar apos login OK" -- um login OK nunca
        // acontece numa conta ja bloqueada (isLocked() e checado ANTES da senha em
        // AuthService.login), mas o metodo em si nao deve, por acidente, servir de
        // atalho para destravar uma conta bloqueada.
        String email = uniqueEmail();
        for (int i = 0; i < 5; i++) {
            loginLockoutService.registerFailure(email, "tenant-a");
        }
        assertThat(loginLockoutService.isLocked(email, "tenant-a")).isTrue();

        loginLockoutService.clearFailures(email, "tenant-a");

        assertThat(loginLockoutService.isLocked(email, "tenant-a")).isTrue();
    }

    @Test
    void differentTenantScopes_forSameEmail_areIsolated() {
        String email = uniqueEmail();
        for (int i = 0; i < 5; i++) {
            loginLockoutService.registerFailure(email, "tenant-a");
        }

        assertThat(loginLockoutService.isLocked(email, "tenant-a")).isTrue();
        // Mesmo email, tenant diferente -- contador independente.
        assertThat(loginLockoutService.isLocked(email, "tenant-b")).isFalse();
    }

    @Test
    void emailComparison_isCaseInsensitive() {
        String email = "Case-Sensitive-" + UUID.randomUUID() + "@Test.Local";
        for (int i = 0; i < 5; i++) {
            loginLockoutService.registerFailure(email.toUpperCase(), "tenant-a");
        }

        assertThat(loginLockoutService.isLocked(email.toLowerCase(), "tenant-a")).isTrue();
    }

    @Test
    void registerFailure_firstAttempt_setsExpiryOnAttemptsKey() {
        String email = uniqueEmail();
        loginLockoutService.registerFailure(email, "tenant-a");

        Long ttl = redisTemplate.getExpire(
                ATTEMPTS_KEY_PREFIX + email.toLowerCase() + ":tenant-a", TimeUnit.SECONDS);

        assertThat(ttl).isNotNull().isPositive();
        assertThat(ttl).isLessThanOrEqualTo(Duration.ofMinutes(15).toSeconds());
    }

    @Test
    void registerFailure_reachingThreshold_setsLockKeyWithFifteenMinuteTtl() {
        String email = uniqueEmail();
        for (int i = 0; i < 5; i++) {
            loginLockoutService.registerFailure(email, "tenant-a");
        }

        Long ttl = redisTemplate.getExpire(
                LOCK_KEY_PREFIX + email.toLowerCase() + ":tenant-a", TimeUnit.SECONDS);

        assertThat(ttl).isNotNull().isPositive();
        assertThat(ttl).isLessThanOrEqualTo(Duration.ofMinutes(15).toSeconds());
    }

    private String uniqueEmail() {
        return "lockout-" + UUID.randomUUID() + "@test.local";
    }
}
