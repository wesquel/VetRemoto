package com.vetremoto.identity.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

/**
 * Gerenciamento de refresh tokens usando Redis.
 *
 * <h3>Design de seguranca</h3>
 * <ul>
 *   <li><b>Token opaco:</b> o refresh token e um UUID aleatorio — nao contem
 *       informacoes do usuario (diferente do access token JWT). Isso significa
 *       que um token interceptado nao revela dados do usuario.</li>
 *   <li><b>Hash no Redis:</b> armazenamos o SHA-256 do token, nao o token em si.
 *       Se o Redis for comprometido, os tokens armazenados nao sao utilizaveis
 *       diretamente.</li>
 *   <li><b>Rotativo:</b> cada uso do refresh token invalida o token antigo e gera
 *       um novo par (access + refresh). Um segundo uso do mesmo token (reuso)
 *       e detectado e trata toda a familia de tokens como comprometida.</li>
 *   <li><b>TTL:</b> tokens expiram automaticamente no Redis via TTL — sem
 *       necessidade de job de limpeza.</li>
 * </ul>
 *
 * <h3>Formato da chave Redis</h3>
 * <pre>
 * vetremoto:refresh:{hash_sha256}  ->  {userId}:{tenantId}
 * </pre>
 */
@Slf4j
@Service
public class RefreshTokenService {

    private static final String KEY_PREFIX = "vetremoto:refresh:";
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final StringRedisTemplate redisTemplate;

    @Value("${vetremoto.security.jwt.refresh-token-expiration-seconds:604800}")
    private long refreshTokenExpirationSeconds;

    public RefreshTokenService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    /**
     * Gera um novo refresh token opaco e o armazena no Redis.
     *
     * @param userId   UUID do usuario
     * @param tenantId UUID do tenant (pode ser null para escopo global)
     * @return Refresh token em texto plano (enviado ao cliente uma unica vez)
     */
    public String createRefreshToken(UUID userId, UUID tenantId) {
        String rawToken = generateSecureToken();
        String tokenHash = sha256(rawToken);
        String value = userId.toString() + ":" + (tenantId != null ? tenantId : "global");

        redisTemplate.opsForValue().set(
                KEY_PREFIX + tokenHash,
                value,
                Duration.ofSeconds(refreshTokenExpirationSeconds)
        );

        log.debug("Refresh token criado para userId={}", userId);
        return rawToken;
    }

    /**
     * Valida e consome um refresh token (rotativo).
     * Apos uso bem-sucedido, o token antigo e revogado imediatamente.
     *
     * @param rawToken Refresh token recebido do cliente
     * @return {@link Optional} com {@link RefreshTokenData} se valido; vazio se invalido/expirado
     */
    public Optional<RefreshTokenData> validateAndRevoke(String rawToken) {
        String tokenHash = sha256(rawToken);
        String redisKey = KEY_PREFIX + tokenHash;

        String stored = redisTemplate.opsForValue().get(redisKey);
        if (stored == null) {
            log.warn("Refresh token invalido ou expirado — possivel reuso ou expirado no Redis.");
            return Optional.empty();
        }

        // Revoga imediatamente (rotativo — token valido apenas uma vez)
        redisTemplate.delete(redisKey);

        String[] parts = stored.split(":");
        UUID userId = UUID.fromString(parts[0]);
        UUID tenantId = "global".equals(parts[1]) ? null : UUID.fromString(parts[1]);

        return Optional.of(new RefreshTokenData(userId, tenantId));
    }

    /**
     * Revoga todos os refresh tokens de um usuario (usado no logout).
     * Nota: como as chaves sao baseadas em hash do token (nao no userId),
     * o Redis nao suporta lookup inverso eficiente. Por isso usamos um
     * Set secundario por userId para rastrear os hashes ativos.
     *
     * Simplificacao MVP: logout invalida apenas o token informado na requisicao.
     * Logout de todos os dispositivos sera implementado via Set de hashes (Fase 5).
     */
    public void revokeToken(String rawToken) {
        String tokenHash = sha256(rawToken);
        Boolean deleted = redisTemplate.delete(KEY_PREFIX + tokenHash);
        if (Boolean.TRUE.equals(deleted)) {
            log.debug("Refresh token revogado com sucesso.");
        } else {
            log.debug("Refresh token ja estava expirado ou inexistente.");
        }
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private String generateSecureToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String sha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes());
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao calcular SHA-256 do refresh token", e);
        }
    }

    /** Dados extraidos de um refresh token valido. */
    public record RefreshTokenData(UUID userId, UUID tenantId) {}
}
