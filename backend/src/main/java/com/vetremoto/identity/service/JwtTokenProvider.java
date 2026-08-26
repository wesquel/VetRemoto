package com.vetremoto.identity.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Emissor e validador de tokens JWT do VetRemoto (MVP).
 *
 * <h3>Claims do access token</h3>
 * <p>As claims sao nomeadas para compatibilidade com AWS Cognito (V2/V3):</p>
 * <ul>
 *   <li>{@code sub} — user_id (UUID)</li>
 *   <li>{@code tenant_id} / {@code custom:tenant_id} — UUID do municipio</li>
 *   <li>{@code roles} / {@code cognito:groups} — lista de papeis</li>
 *   <li>{@code is_global_scope} / {@code custom:is_global_scope} — escopo global</li>
 * </ul>
 *
 * <h3>Tipos de token</h3>
 * <ul>
 *   <li><b>Access token:</b> curta duracao (15 min por padrao), enviado no header
 *       {@code Authorization: Bearer <token>} em toda requisicao autenticada.</li>
 *   <li><b>Refresh token:</b> longa duracao (7 dias), opaco (UUID aleatorio),
 *       armazenado como hash no Redis pelo {@link RefreshTokenService}. Rotativo
 *       — invalido apos o primeiro uso.</li>
 * </ul>
 *
 * <p>Na migracao para Cognito (V2/V3), esta classe sera removida — o Cognito
 * assume a emissao dos tokens. O {@link JwtDecoder} do Spring Security continuara
 * funcionando apontando para o JWKS do Cognito.</p>
 */
@Slf4j
@Service
public class JwtTokenProvider {

    private final JwtEncoder jwtEncoder;

    @Value("${vetremoto.security.jwt.access-token-expiration-seconds:900}")
    private long accessTokenExpirationSeconds;

    public JwtTokenProvider(JwtEncoder jwtEncoder) {
        this.jwtEncoder = jwtEncoder;
    }

    /**
     * Gera um access token JWT assinado com RSA.
     *
     * @param userId         UUID do usuario autenticado
     * @param tenantId       UUID do municipio (null para escopo global)
     * @param roles          Lista de papeis (ex.: ["veterinarian", "coordinator"])
     * @param isGlobalScope  true para platform_admin/auditor global
     * @return JWT assinado em formato compacto (header.payload.signature)
     */
    public String generateAccessToken(
            UUID userId,
            UUID tenantId,
            List<String> roles,
            boolean isGlobalScope) {

        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(accessTokenExpirationSeconds);

        JwtClaimsSet.Builder claimsBuilder = JwtClaimsSet.builder()
                .issuer("vetremoto")                // Em prod: URL da app ou Cognito pool
                .issuedAt(now)
                .expiresAt(expiry)
                .subject(userId.toString())
                // Claims primarias (MVP)
                .claim("roles", roles)
                .claim("is_global_scope", isGlobalScope)
                // Claims no padrao Cognito (facilita migracao V2/V3 sem quebrar clientes)
                .claim("cognito:groups", roles)
                .claim("custom:is_global_scope", String.valueOf(isGlobalScope));

        // tenant_id apenas para usuarios de escopo de municipio
        if (tenantId != null) {
            claimsBuilder
                .claim("tenant_id", tenantId.toString())
                .claim("custom:tenant_id", tenantId.toString());
        }

        JwtClaimsSet claims = claimsBuilder.build();

        String token = jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
        log.debug("Access token gerado: user={}, tenant={}, expiresIn={}s",
                  userId, tenantId, accessTokenExpirationSeconds);
        return token;
    }

    /**
     * Duracao do access token em segundos (para popular o campo {@code expires_in}
     * da resposta de login).
     */
    public long getAccessTokenExpirationSeconds() {
        return accessTokenExpirationSeconds;
    }
}
