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
import java.util.Set;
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
 *   <li><b>Rotativo com deteccao de reuso:</b> cada uso do refresh token invalida
 *       o token antigo e gera um novo par (access + refresh), carregando adiante
 *       o mesmo {@code familyId} (uma "familia" = todos os tokens derivados de um
 *       unico login). Se um token ja consumido for apresentado de novo (reuso —
 *       sinal de token roubado), a familia inteira e revogada, forcando novo
 *       login em todos os dispositivos daquela sessao.</li>
 *   <li><b>TTL:</b> tokens expiram automaticamente no Redis via TTL — sem
 *       necessidade de job de limpeza.</li>
 * </ul>
 *
 * <h3>Formato das chaves Redis</h3>
 * <pre>
 * vetremoto:refresh:{hash}         -> {userId}:{tenantId}:{familyId}      (token ativo)
 * vetremoto:refresh:family:{fid}   -> SET de hashes ativos da familia
 * vetremoto:refresh:used:{hash}    -> {familyId}                          (tombstone p/ deteccao de reuso)
 * vetremoto:refresh:byuser:{uid}   -> SET de hashes ativos do usuario (todas as familias)
 * </pre>
 */
@Slf4j
@Service
public class RefreshTokenService {

    private static final String KEY_PREFIX = "vetremoto:refresh:";
    private static final String FAMILY_KEY_PREFIX = "vetremoto:refresh:family:";
    private static final String USED_KEY_PREFIX = "vetremoto:refresh:used:";
    private static final String BY_USER_KEY_PREFIX = "vetremoto:refresh:byuser:";
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final StringRedisTemplate redisTemplate;

    @Value("${vetremoto.security.jwt.refresh-token-expiration-seconds:604800}")
    private long refreshTokenExpirationSeconds;

    public RefreshTokenService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    /** Gera um novo refresh token opaco pra um login novo — comeca uma familia nova. */
    public String createRefreshToken(UUID userId, UUID tenantId) {
        return createRefreshToken(userId, tenantId, UUID.randomUUID());
    }

    /**
     * Gera um novo refresh token opaco e o armazena no Redis, dentro da familia informada
     * (rotacao de um token existente carrega o {@code familyId} adiante).
     *
     * @param userId   UUID do usuario
     * @param tenantId UUID do tenant (pode ser null para escopo global)
     * @param familyId Familia de tokens deste login — mesma em toda rotacao subsequente
     * @return Refresh token em texto plano (enviado ao cliente uma unica vez)
     */
    public String createRefreshToken(UUID userId, UUID tenantId, UUID familyId) {
        String rawToken = generateSecureToken();
        String tokenHash = sha256(rawToken);
        String value = userId + ":" + (tenantId != null ? tenantId : "global") + ":" + familyId;
        Duration ttl = Duration.ofSeconds(refreshTokenExpirationSeconds);

        redisTemplate.opsForValue().set(KEY_PREFIX + tokenHash, value, ttl);
        redisTemplate.opsForSet().add(FAMILY_KEY_PREFIX + familyId, tokenHash);
        redisTemplate.expire(FAMILY_KEY_PREFIX + familyId, ttl);
        redisTemplate.opsForSet().add(BY_USER_KEY_PREFIX + userId, tokenHash);
        redisTemplate.expire(BY_USER_KEY_PREFIX + userId, ttl);

        log.debug("Refresh token criado para userId={}, familyId={}", userId, familyId);
        return rawToken;
    }

    /**
     * Valida e consome um refresh token (rotativo).
     * Apos uso bem-sucedido, o token antigo e revogado imediatamente e um tombstone
     * e gravado — se esse mesmo token for apresentado de novo, sera reconhecido como
     * reuso e a familia inteira sera revogada em {@link #validateAndRevoke}.
     *
     * @param rawToken Refresh token recebido do cliente
     * @return {@link Optional} com {@link RefreshTokenData} se valido; vazio se invalido/expirado/reusado
     */
    public Optional<RefreshTokenData> validateAndRevoke(String rawToken) {
        String tokenHash = sha256(rawToken);
        String redisKey = KEY_PREFIX + tokenHash;

        String stored = redisTemplate.opsForValue().get(redisKey);
        if (stored == null) {
            String reusedFamilyId = redisTemplate.opsForValue().get(USED_KEY_PREFIX + tokenHash);
            if (reusedFamilyId != null) {
                log.warn("Reuso de refresh token detectado — revogando familia {}", reusedFamilyId);
                revokeFamily(reusedFamilyId);
            } else {
                log.warn("Refresh token invalido ou expirado.");
            }
            return Optional.empty();
        }

        String[] parts = stored.split(":");
        UUID userId = UUID.fromString(parts[0]);
        UUID tenantId = "global".equals(parts[1]) ? null : UUID.fromString(parts[1]);
        UUID familyId = UUID.fromString(parts[2]);

        redisTemplate.delete(redisKey);
        redisTemplate.opsForSet().remove(FAMILY_KEY_PREFIX + familyId, tokenHash);
        redisTemplate.opsForSet().remove(BY_USER_KEY_PREFIX + userId, tokenHash);
        redisTemplate.opsForValue().set(
                USED_KEY_PREFIX + tokenHash, familyId.toString(), Duration.ofSeconds(refreshTokenExpirationSeconds));

        return Optional.of(new RefreshTokenData(userId, tenantId, familyId));
    }

    /** Revoga o refresh token informado (logout do dispositivo atual). */
    public void revokeToken(String rawToken) {
        String tokenHash = sha256(rawToken);
        String redisKey = KEY_PREFIX + tokenHash;
        String stored = redisTemplate.opsForValue().get(redisKey);
        Boolean deleted = redisTemplate.delete(redisKey);

        if (Boolean.TRUE.equals(deleted) && stored != null) {
            String[] parts = stored.split(":");
            redisTemplate.opsForSet().remove(FAMILY_KEY_PREFIX + parts[2], tokenHash);
            redisTemplate.opsForSet().remove(BY_USER_KEY_PREFIX + parts[0], tokenHash);
            log.debug("Refresh token revogado com sucesso.");
        } else {
            log.debug("Refresh token ja estava expirado ou inexistente.");
        }
    }

    /** Revoga todos os refresh tokens ativos do usuario, em qualquer dispositivo/familia ("sair de todos os dispositivos"). */
    public void revokeAllForUser(UUID userId) {
        String byUserKey = BY_USER_KEY_PREFIX + userId;
        Set<String> hashes = redisTemplate.opsForSet().members(byUserKey);
        if (hashes != null) {
            for (String hash : hashes) {
                redisTemplate.delete(KEY_PREFIX + hash);
            }
        }
        redisTemplate.delete(byUserKey);
        log.info("Todos os refresh tokens de userId={} foram revogados.", userId);
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private void revokeFamily(String familyId) {
        String familyKey = FAMILY_KEY_PREFIX + familyId;
        Set<String> hashes = redisTemplate.opsForSet().members(familyKey);
        if (hashes != null) {
            for (String hash : hashes) {
                String value = redisTemplate.opsForValue().get(KEY_PREFIX + hash);
                redisTemplate.delete(KEY_PREFIX + hash);
                redisTemplate.delete(USED_KEY_PREFIX + hash);
                if (value != null) {
                    redisTemplate.opsForSet().remove(BY_USER_KEY_PREFIX + value.split(":")[0], hash);
                }
            }
        }
        redisTemplate.delete(familyKey);
    }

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
    public record RefreshTokenData(UUID userId, UUID tenantId, UUID familyId) {}
}
