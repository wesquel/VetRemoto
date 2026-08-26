package com.vetremoto.identity.service;

import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.dto.*;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.repository.UserRepository;
import com.vetremoto.identity.repository.UserRoleRepository;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Servico de autenticacao do VetRemoto (MVP — JWT proprio com Spring Security).
 *
 * <p>Fluxo de login com MFA desabilitado (dev/MVP):</p>
 * <pre>
 * POST /auth/login  →  valida credenciais  →  gera access + refresh token  →  200 OK
 * </pre>
 *
 * <p>Fluxo de login com MFA habilitado (produção):</p>
 * <pre>
 * POST /auth/login  →  valida credenciais  →  202 + mfaChallengeId
 * POST /auth/mfa/verify  →  valida OTP  →  gera access + refresh token  →  200 OK
 * </pre>
 *
 * <p>Na migracao para Cognito (V2/V3), este servico sera removido ou reduzido
 * para apenas buscar dados de perfil do usuario no banco local — a autenticacao
 * em si sera delegada ao Cognito.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final UserRoleRepository userRoleRepository;
    private final JwtTokenProvider jwtTokenProvider;
    private final RefreshTokenService refreshTokenService;
    private final PasswordEncoder passwordEncoder;

    /**
     * Autentica o usuario com email + senha.
     *
     * @param request Payload de login com email, senha e slug do tenant
     * @return {@link LoginResponse} com tokens (MFA desabilitado) ou challenge MFA
     * @throws BadCredentialsException    se credenciais invalidas (nao revela qual esta errada)
     * @throws BusinessRuleException      se o usuario esta suspenso/inativo
     * @throws ResourceNotFoundException  se o tenant nao for encontrado pelo slug
     */
    @Transactional
    public LoginResponse login(LoginRequest request) {
        // 1. Resolve o tenant pelo slug (se fornecido)
        UUID tenantId = null;
        if (request.tenantSlug() != null && !request.tenantSlug().isBlank()) {
            Tenant tenant = tenantRepository.findBySlug(request.tenantSlug())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Tenant nao encontrado para o slug: " + request.tenantSlug()));

            if (tenant.getStatus() == Tenant.TenantStatus.suspended
                    || tenant.getStatus() == Tenant.TenantStatus.terminated) {
                throw new BusinessRuleException("Municipio com acesso suspenso ou encerrado.");
            }
            tenantId = tenant.getId();
        }

        // 2. Busca o usuario (tenant-scoped ou global)
        final UUID finalTenantId = tenantId;
        User user = (tenantId != null)
                ? userRepository.findByEmailIgnoreCaseAndTenantId(request.email(), tenantId)
                    .orElseThrow(() -> new BadCredentialsException("Credenciais invalidas."))
                : userRepository.findGlobalUserByEmail(request.email())
                    .orElseThrow(() -> new BadCredentialsException("Credenciais invalidas."));

        // 3. Valida status do usuario
        validateUserStatus(user);

        // 4. Valida a senha (sem revelar qual campo esta errado — seguranca)
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            log.warn("Tentativa de login com senha incorreta para email={}, tenant={}",
                     request.email(), request.tenantSlug());
            throw new BadCredentialsException("Credenciais invalidas.");
        }

        // 5. Atualiza last_login_at
        userRepository.updateLastLoginAt(user.getId(), OffsetDateTime.now());

        // 6. Verifica MFA
        if (user.isMfaEnabled()) {
            String challengeId = generateMfaChallenge(user.getId());
            log.info("Desafio MFA gerado para userId={}", user.getId());
            return LoginResponse.withMfaChallenge(challengeId);
        }

        // 7. Emite tokens
        return issueTokens(user, finalTenantId);
    }

    /**
     * Verifica o codigo OTP do desafio MFA e emite os tokens.
     * MVP: validacao simplificada. Producao: integrar com TOTP/SMS real.
     */
    @Transactional
    public LoginResponse verifyMfa(MfaVerifyRequest request) {
        // TODO Fase 5: implementar validacao real de TOTP/SMS com challenge no Redis
        throw new BusinessRuleException("MFA nao implementado no MVP. Habilite apenas em producao.");
    }

    /**
     * Renova o access token usando o refresh token (rotativo).
     * O refresh token antigo e invalidado e um novo par e emitido.
     */
    @Transactional
    public LoginResponse refresh(RefreshTokenRequest request) {
        RefreshTokenService.RefreshTokenData tokenData = refreshTokenService
                .validateAndRevoke(request.refreshToken())
                .orElseThrow(() -> new BadCredentialsException(
                        "Refresh token invalido ou expirado. Faca login novamente."));

        User user = userRepository.findById(tokenData.userId())
                .orElseThrow(() -> new BadCredentialsException("Usuario nao encontrado."));

        validateUserStatus(user);

        return issueTokens(user, tokenData.tenantId());
    }

    /**
     * Invalida o refresh token informado (logout do dispositivo atual).
     */
    public void logout(String refreshToken) {
        refreshTokenService.revokeToken(refreshToken);
        log.info("Logout realizado — refresh token revogado.");
    }

    /**
     * Retorna o perfil do usuario autenticado a partir do JWT.
     * Busca dados complementares (fullName, mfaEnabled) no banco.
     */
    @Transactional(readOnly = true)
    public UserProfileDto getProfile(Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));

        List<String> roles = jwt.getClaimAsStringList("roles");
        String tenantSlug = user.getTenant() != null ? user.getTenant().getSlug() : null;

        return new UserProfileDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getTenantId(),
                tenantSlug,
                roles != null ? roles : List.of(),
                user.isMfaEnabled(),
                user.getLastLoginAt()
        );
    }

    // ── Helpers privados ─────────────────────────────────────────────────────

    private LoginResponse issueTokens(User user, UUID tenantId) {
        List<String> roles = (tenantId != null)
                ? userRoleRepository.findRoleCodesForTenant(user.getId(), tenantId)
                : userRoleRepository.findGlobalRoleCodes(user.getId());
        boolean isGlobal = userRoleRepository.existsByUserIdAndTenantIdIsNull(user.getId());

        String accessToken = jwtTokenProvider.generateAccessToken(
                user.getId(), tenantId, roles, isGlobal);

        String refreshToken = refreshTokenService.createRefreshToken(user.getId(), tenantId);

        log.info("Login bem-sucedido: userId={}, tenant={}", user.getId(), tenantId);
        return LoginResponse.withTokens(
                accessToken,
                refreshToken,
                jwtTokenProvider.getAccessTokenExpirationSeconds()
        );
    }

    private void validateUserStatus(User user) {
        switch (user.getStatus()) {
            case suspended -> throw new BusinessRuleException("Conta suspensa. Contate o administrador.");
            case inactive  -> throw new BusinessRuleException("Conta inativa. Contate o administrador.");
            case invited   -> throw new BusinessRuleException(
                    "Conta ainda nao ativada. Verifique o e-mail de convite.");
            default -> {}
        }
    }

    private String generateMfaChallenge(UUID userId) {
        // MVP: gera um ID de challenge e armazena no Redis com TTL de 5 minutos
        // TODO Fase 5: integrar com TOTP (Google Authenticator) ou SMS
        return "mfa-" + UUID.randomUUID();
    }
}
