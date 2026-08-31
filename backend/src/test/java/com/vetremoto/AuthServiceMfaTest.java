package com.vetremoto;

import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.dto.LoginRequest;
import com.vetremoto.identity.dto.LoginResponse;
import com.vetremoto.identity.dto.MfaVerifyRequest;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.repository.UserRepository;
import com.vetremoto.identity.service.AuthService;
import com.vetremoto.shared.exception.BusinessRuleException;
import dev.samstevens.totp.code.CodeGenerator;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Testes de integracao do fluxo de MFA (TOTP — RFC 6238) do {@link AuthService}:
 * setup/confirm/disable e a segunda etapa do login (verify). Ate esta suite,
 * NENHUM teste automatizado exercitava a verificacao de codigo OTP em si — apenas
 * curl manual, exatamente o mesmo padrao de risco do bug de billing.
 *
 * <p>Os codigos OTP "corretos" usados aqui sao gerados com a mesma biblioteca
 * ({@code dev.samstevens.totp}) usada em producao, a partir do segredo do usuario —
 * nao sao valores fixos.</p>
 */
class AuthServiceMfaTest extends AbstractIntegrationTest {

    private static final String PASSWORD = "Senha@12345";

    @Autowired
    private AuthService authService;

    @Autowired
    private TenantRepository tenantRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private final CodeGenerator codeGenerator = new DefaultCodeGenerator();

    private Tenant tenant;
    private User user;
    private String email;

    @BeforeEach
    void seedTenantAndUser() {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        tenant = new Tenant();
        tenant.setName("Municipio MFA Test " + unique);
        tenant.setSlug("mfa-test-" + unique);
        tenant.setStatus(Tenant.TenantStatus.active);
        tenant = tenantRepository.save(tenant);

        email = "mfa-" + unique + "@test.local";
        user = new User();
        user.setTenantId(tenant.getId());
        user.setFullName("Usuario MFA Test");
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
        user.setStatus(User.UserStatus.active);
        user = userRepository.save(user);
    }

    // ── setup / confirm ─────────────────────────────────────────────────────

    @Test
    void confirmMfaSetup_withCorrectCode_enablesMfaAndClearsNothing() throws Exception {
        String secret = generateSetupSecret();

        authService.confirmMfaSetup(user.getId(), validCodeFor(secret));

        User reloaded = userRepository.findById(user.getId()).orElseThrow();
        assertThat(reloaded.isMfaEnabled()).isTrue();
        assertThat(reloaded.getMfaSecret()).isEqualTo(secret);
    }

    @Test
    void confirmMfaSetup_withWrongCode_throwsAndLeavesMfaDisabled() throws Exception {
        generateSetupSecret();

        assertThatThrownBy(() -> authService.confirmMfaSetup(user.getId(), "000000"))
                .isInstanceOf(BusinessRuleException.class);

        User reloaded = userRepository.findById(user.getId()).orElseThrow();
        assertThat(reloaded.isMfaEnabled()).isFalse();
    }

    @Test
    void confirmMfaSetup_withoutPriorSetup_throws() {
        assertThatThrownBy(() -> authService.confirmMfaSetup(user.getId(), "123456"))
                .isInstanceOf(BusinessRuleException.class);
    }

    // ── login + verify (segunda etapa) ──────────────────────────────────────

    @Test
    void login_withMfaEnabled_returnsChallengeInsteadOfTokens() throws Exception {
        enableMfaForUser();

        LoginResponse response = authService.login(new LoginRequest(email, PASSWORD, tenant.getSlug()));

        assertThat(response.mfaRequired()).isTrue();
        assertThat(response.mfaChallengeId()).isNotBlank();
        assertThat(response.accessToken()).isNull();
        assertThat(response.refreshToken()).isNull();
    }

    @Test
    void verifyMfa_withCorrectCode_issuesTokensAndConsumesChallenge() throws Exception {
        String secret = enableMfaForUser();

        LoginResponse loginResponse = authService.login(new LoginRequest(email, PASSWORD, tenant.getSlug()));
        LoginResponse verifyResponse = authService.verifyMfa(
                new MfaVerifyRequest(loginResponse.mfaChallengeId(), validCodeFor(secret)));

        assertThat(verifyResponse.accessToken()).isNotBlank();
        assertThat(verifyResponse.refreshToken()).isNotBlank();
        assertThat(verifyResponse.mfaRequired()).isFalse();

        // Uso unico do desafio — reapresentar o mesmo challengeId falha mesmo com o codigo certo.
        assertThatThrownBy(() -> authService.verifyMfa(
                new MfaVerifyRequest(loginResponse.mfaChallengeId(), validCodeFor(secret))))
                .isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void verifyMfa_withWrongCode_throwsAndIssuesNoTokens() throws Exception {
        String secret = enableMfaForUser();
        LoginResponse loginResponse = authService.login(new LoginRequest(email, PASSWORD, tenant.getSlug()));

        // Codigo garantidamente errado (o correto so bate por acaso em 1 em 1.000.000 execucoes).
        String wrongCode = validCodeFor(secret).equals("000000") ? "111111" : "000000";

        assertThatThrownBy(() -> authService.verifyMfa(
                new MfaVerifyRequest(loginResponse.mfaChallengeId(), wrongCode)))
                .isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void verifyMfa_withUnknownChallengeId_throws() {
        assertThatThrownBy(() -> authService.verifyMfa(new MfaVerifyRequest("mfa-" + UUID.randomUUID(), "123456")))
                .isInstanceOf(BadCredentialsException.class);
    }

    // ── disable ──────────────────────────────────────────────────────────────

    @Test
    void disableMfa_withCorrectCode_turnsOffMfaAndClearsSecret() throws Exception {
        String secret = enableMfaForUser();

        authService.disableMfa(user.getId(), validCodeFor(secret));

        User reloaded = userRepository.findById(user.getId()).orElseThrow();
        assertThat(reloaded.isMfaEnabled()).isFalse();
        assertThat(reloaded.getMfaSecret()).isNull();
    }

    @Test
    void disableMfa_withWrongCode_throwsAndLeavesMfaEnabled() throws Exception {
        String secret = enableMfaForUser();
        String wrongCode = validCodeFor(secret).equals("000000") ? "111111" : "000000";

        assertThatThrownBy(() -> authService.disableMfa(user.getId(), wrongCode))
                .isInstanceOf(BusinessRuleException.class);

        User reloaded = userRepository.findById(user.getId()).orElseThrow();
        assertThat(reloaded.isMfaEnabled()).isTrue();
    }

    @Test
    void disableMfa_whenMfaNotEnabled_throws() {
        assertThatThrownBy(() -> authService.disableMfa(user.getId(), "123456"))
                .isInstanceOf(BusinessRuleException.class);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    /** Gera e grava um segredo TOTP pendente de confirmacao (equivalente a POST /auth/mfa/setup). */
    private String generateSetupSecret() {
        return authService.generateMfaSetup(user.getId()).secret();
    }

    /** Gera o segredo, confirma a ativacao com um codigo valido e devolve o segredo (MFA ligado ao final). */
    private String enableMfaForUser() throws Exception {
        String secret = generateSetupSecret();
        authService.confirmMfaSetup(user.getId(), validCodeFor(secret));
        return secret;
    }

    /** Gera o codigo TOTP de 6 digitos valido no instante atual, a partir do segredo — mesma formula do servidor. */
    private String validCodeFor(String secret) throws Exception {
        long counter = System.currentTimeMillis() / 1000L / 30L;
        return codeGenerator.generate(secret, counter);
    }
}
