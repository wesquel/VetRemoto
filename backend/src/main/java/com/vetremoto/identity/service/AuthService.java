package com.vetremoto.identity.service;

import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.dto.*;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.repository.UserRepository;
import com.vetremoto.identity.repository.UserRoleRepository;
import com.vetremoto.shared.exception.AccountLockedException;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import dev.samstevens.totp.code.CodeVerifier;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.code.DefaultCodeVerifier;
import dev.samstevens.totp.code.HashingAlgorithm;
import dev.samstevens.totp.exceptions.QrGenerationException;
import dev.samstevens.totp.qr.QrData;
import dev.samstevens.totp.qr.QrGenerator;
import dev.samstevens.totp.qr.ZxingPngQrGenerator;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.secret.SecretGenerator;
import dev.samstevens.totp.time.SystemTimeProvider;
import dev.samstevens.totp.util.Utils;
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
 * <p>Fluxo de login sem MFA (usuario com {@code mfa_enabled=false}):</p>
 * <pre>
 * POST /auth/login  →  valida credenciais  →  gera access + refresh token  →  200 OK
 * </pre>
 *
 * <p>Fluxo de login com MFA (TOTP — RFC 6238):</p>
 * <pre>
 * POST /auth/login  →  valida credenciais  →  202 + mfaChallengeId
 * POST /auth/mfa/verify  →  valida OTP  →  gera access + refresh token  →  200 OK
 * </pre>
 *
 * <p>Ativacao/desativacao de MFA (qualquer usuario autenticado, a qualquer momento):</p>
 * <pre>
 * POST /auth/mfa/setup    →  gera segredo TOTP + QR code (mfa_enabled ainda false)
 * POST /auth/mfa/confirm  →  valida o primeiro codigo  →  liga mfa_enabled
 * POST /auth/mfa/disable  →  exige um codigo valido  →  desliga mfa_enabled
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

    private static final String MFA_ISSUER = "VetRemoto";

    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final UserRoleRepository userRoleRepository;
    private final JwtTokenProvider jwtTokenProvider;
    private final RefreshTokenService refreshTokenService;
    private final MfaChallengeService mfaChallengeService;
    private final LoginLockoutService loginLockoutService;
    private final PasswordEncoder passwordEncoder;

    private final SecretGenerator mfaSecretGenerator = new DefaultSecretGenerator();
    private final QrGenerator mfaQrGenerator = new ZxingPngQrGenerator();
    private final CodeVerifier mfaCodeVerifier = new DefaultCodeVerifier(new DefaultCodeGenerator(), new SystemTimeProvider());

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
        String tenantScope = (request.tenantSlug() != null && !request.tenantSlug().isBlank())
                ? request.tenantSlug() : "global";

        // 0. Bloqueio por tentativas invalidas anteriores — checado ANTES de tocar senha/banco.
        if (loginLockoutService.isLocked(request.email(), tenantScope)) {
            throw new AccountLockedException(
                    "Muitas tentativas de login invalidas. Tente novamente em alguns minutos.");
        }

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
                    .orElseGet(() -> failLogin(request.email(), tenantScope))
                : userRepository.findGlobalUserByEmail(request.email())
                    .orElseGet(() -> failLogin(request.email(), tenantScope));

        // 3. Valida status do usuario
        validateUserStatus(user);

        // 4. Valida a senha (sem revelar qual campo esta errado — seguranca)
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            log.warn("Tentativa de login com senha incorreta para email={}, tenant={}",
                     request.email(), request.tenantSlug());
            failLogin(request.email(), tenantScope);
        }

        // 5. Login valido — zera o contador de tentativas e atualiza last_login_at
        loginLockoutService.clearFailures(request.email(), tenantScope);
        userRepository.updateLastLoginAt(user.getId(), OffsetDateTime.now());

        // 6. Verifica MFA
        if (user.isMfaEnabled()) {
            String challengeId = mfaChallengeService.createChallenge(user.getId(), finalTenantId);
            log.info("Desafio MFA gerado para userId={}", user.getId());
            return LoginResponse.withMfaChallenge(challengeId);
        }

        // 7. Emite tokens
        return issueTokens(user, finalTenantId);
    }

    /**
     * Verifica o codigo TOTP do desafio MFA (segunda etapa do login) e emite os tokens.
     */
    @Transactional
    public LoginResponse verifyMfa(MfaVerifyRequest request) {
        MfaChallengeService.ChallengeData challenge = mfaChallengeService
                .consumeChallenge(request.mfaChallengeId())
                .orElseThrow(() -> new BadCredentialsException("Desafio MFA invalido ou expirado. Faca login novamente."));

        User user = userRepository.findById(challenge.userId())
                .orElseThrow(() -> new BadCredentialsException("Usuario nao encontrado."));

        if (!user.isMfaEnabled() || user.getMfaSecret() == null
                || !mfaCodeVerifier.isValidCode(user.getMfaSecret(), request.otpCode())) {
            throw new BadCredentialsException("Codigo OTP invalido.");
        }

        return issueTokens(user, challenge.tenantId());
    }

    /**
     * Inicia a ativacao de MFA: gera um novo segredo TOTP (grava em {@code mfa_secret},
     * mas mantem {@code mfa_enabled=false} ate a confirmacao) e devolve o QR code para
     * escanear num app autenticador.
     */
    @Transactional
    public MfaSetupResponse generateMfaSetup(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));

        String secret = mfaSecretGenerator.generate();
        user.setMfaSecret(secret);
        userRepository.save(user);

        QrData qrData = new QrData.Builder()
                .label(user.getEmail())
                .secret(secret)
                .issuer(MFA_ISSUER)
                .algorithm(HashingAlgorithm.SHA1)
                .digits(6)
                .period(30)
                .build();

        String qrCodeDataUri;
        try {
            byte[] imageData = mfaQrGenerator.generate(qrData);
            qrCodeDataUri = Utils.getDataUriForImage(imageData, mfaQrGenerator.getImageMimeType());
        } catch (QrGenerationException e) {
            throw new IllegalStateException("Falha ao gerar o QR code de MFA.", e);
        }

        log.info("Segredo MFA gerado (pendente de confirmacao) para userId={}", userId);
        return new MfaSetupResponse(secret, qrCodeDataUri);
    }

    /** Confirma a ativacao de MFA com o primeiro codigo valido gerado pelo app autenticador. */
    @Transactional
    public void confirmMfaSetup(UUID userId, String otpCode) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));

        if (user.getMfaSecret() == null) {
            throw new BusinessRuleException("Nenhuma ativacao de MFA pendente. Chame /auth/mfa/setup primeiro.");
        }
        if (!mfaCodeVerifier.isValidCode(user.getMfaSecret(), otpCode)) {
            throw new BusinessRuleException("Codigo OTP invalido.");
        }

        user.setMfaEnabled(true);
        userRepository.save(user);
        log.info("MFA ativado para userId={}", userId);
    }

    /**
     * Desativa o MFA da propria conta — exige um codigo valido para provar posse do
     * segundo fator (evita que uma sessao sequestrada desative a protecao sozinha).
     */
    @Transactional
    public void disableMfa(UUID userId, String otpCode) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));

        if (!user.isMfaEnabled() || user.getMfaSecret() == null
                || !mfaCodeVerifier.isValidCode(user.getMfaSecret(), otpCode)) {
            throw new BusinessRuleException("Codigo OTP invalido.");
        }

        user.setMfaEnabled(false);
        user.setMfaSecret(null);
        userRepository.save(user);
        log.info("MFA desativado para userId={}", userId);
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

        return issueTokens(user, tokenData.tenantId(), tokenData.familyId());
    }

    /**
     * Invalida o refresh token informado (logout do dispositivo atual).
     */
    public void logout(String refreshToken) {
        refreshTokenService.revokeToken(refreshToken);
        log.info("Logout realizado — refresh token revogado.");
    }

    /** Encerra todas as sessoes do usuario autenticado, em qualquer dispositivo. */
    public void logoutAllSessions(UUID userId) {
        refreshTokenService.revokeAllForUser(userId);
        log.info("Todas as sessoes de userId={} foram encerradas.", userId);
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

    /** Login novo (senha ou MFA) — sempre comeca uma familia de refresh token nova. */
    private LoginResponse issueTokens(User user, UUID tenantId) {
        return issueTokens(user, tenantId, null);
    }

    /** Renovacao — carrega a familia de refresh token adiante (null = comeca uma nova). */
    private LoginResponse issueTokens(User user, UUID tenantId, UUID familyId) {
        List<String> roles = (tenantId != null)
                ? userRoleRepository.findRoleCodesForTenant(user.getId(), tenantId)
                : userRoleRepository.findGlobalRoleCodes(user.getId());
        boolean isGlobal = userRoleRepository.existsByUserIdAndTenantIdIsNull(user.getId());

        String accessToken = jwtTokenProvider.generateAccessToken(
                user.getId(), tenantId, roles, isGlobal);

        String refreshToken = (familyId != null)
                ? refreshTokenService.createRefreshToken(user.getId(), tenantId, familyId)
                : refreshTokenService.createRefreshToken(user.getId(), tenantId);

        log.info("Login bem-sucedido: userId={}, tenant={}", user.getId(), tenantId);
        return LoginResponse.withTokens(
                accessToken,
                refreshToken,
                jwtTokenProvider.getAccessTokenExpirationSeconds()
        );
    }

    /** Registra a tentativa invalida (pode disparar bloqueio temporario) e sempre lanca. */
    private User failLogin(String email, String tenantScope) {
        loginLockoutService.registerFailure(email, tenantScope);
        throw new BadCredentialsException("Credenciais invalidas.");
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

}
