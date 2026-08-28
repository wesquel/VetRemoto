package com.vetremoto;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Testes de integracao (Postgres + Redis reais via Testcontainers) das regras novas
 * de seguranca de sessao/login: bloqueio por tentativas, revogacao de familia de
 * refresh token em reuso, e "sair de todos os dispositivos".
 */
class AuthSecurityTest extends AbstractIntegrationTest {

    private static final String API = "/api/v1";
    private static final String PASSWORD = "Senha@12345";

    @Autowired
    private TenantRepository tenantRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private final ObjectMapper mapper = new ObjectMapper();

    private String tenantSlug;
    private String email;

    @BeforeEach
    void seedTenantAndUser() {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        Tenant tenant = new Tenant();
        tenant.setName("Municipio Auth Security Test " + unique);
        tenant.setSlug("auth-security-test-" + unique);
        tenant.setStatus(Tenant.TenantStatus.active);
        tenant = tenantRepository.save(tenant);
        tenantSlug = tenant.getSlug();

        email = "auth-security-" + unique + "@test.local";
        User user = new User();
        user.setTenantId(tenant.getId());
        user.setFullName("Usuario Auth Security Test");
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
        user.setStatus(User.UserStatus.active);
        userRepository.save(user);
    }

    @Test
    void login_locksAccountAfterFiveInvalidAttempts() throws Exception {
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(loginRequest(email, "senha-errada"))
                    .andExpect(status().isUnauthorized());
        }

        // 6a tentativa, mesmo com a senha CERTA — a conta ja esta bloqueada.
        mockMvc.perform(loginRequest(email, PASSWORD))
                .andExpect(status().isLocked());
    }

    @Test
    void login_withCorrectPassword_isNeverLocked() throws Exception {
        for (int i = 0; i < 3; i++) {
            mockMvc.perform(loginRequest(email, PASSWORD))
                    .andExpect(status().isOk());
        }
    }

    @Test
    void refresh_reuseOfAlreadyRotatedToken_revokesWholeFamily() throws Exception {
        Tokens first = login(email, PASSWORD);

        // Rotaciona uma vez — token novo emitido, o antigo passa a ser "usado".
        Tokens second = refresh(first.refreshToken());
        assertThat(second.refreshToken()).isNotEqualTo(first.refreshToken());

        // Reusa o token JA CONSUMIDO — deve ser rejeitado.
        mockMvc.perform(refreshRequest(first.refreshToken()))
                .andExpect(status().isUnauthorized());

        // A familia inteira foi revogada — o token da rotacao legitima tambem para de funcionar.
        mockMvc.perform(refreshRequest(second.refreshToken()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refresh_normalRotation_worksOnce() throws Exception {
        Tokens first = login(email, PASSWORD);
        Tokens second = refresh(first.refreshToken());
        assertThat(second.refreshToken()).isNotEqualTo(first.refreshToken());
    }

    @Test
    void logoutAll_revokesEveryActiveSession() throws Exception {
        Tokens sessionOne = login(email, PASSWORD);
        Tokens sessionTwo = login(email, PASSWORD);

        mockMvc.perform(post(API + "/auth/logout-all")
                        .header("Authorization", "Bearer " + sessionOne.accessToken()))
                .andExpect(status().isOk());

        // As DUAS sessoes (nao so a que chamou logout-all) perdem o refresh token.
        mockMvc.perform(refreshRequest(sessionOne.refreshToken()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(refreshRequest(sessionTwo.refreshToken()))
                .andExpect(status().isUnauthorized());
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private record Tokens(String accessToken, String refreshToken) {}

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder loginRequest(
            String email, String password) {
        return post(API + "/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"%s\",\"tenant_slug\":\"%s\"}"
                        .formatted(email, password, tenantSlug));
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder refreshRequest(String refreshToken) {
        return post(API + "/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"refresh_token\":\"%s\"}".formatted(refreshToken));
    }

    /** Faz login e devolve o par de tokens emitido. */
    private Tokens login(String email, String password) throws Exception {
        MockHttpServletResponse response = mockMvc.perform(loginRequest(email, password))
                .andExpect(status().isOk())
                .andReturn().getResponse();
        return new Tokens(extractField(response, "access_token"), extractField(response, "refresh_token"));
    }

    /** Rotaciona o refresh token e devolve o novo par de tokens. */
    private Tokens refresh(String refreshToken) throws Exception {
        MockHttpServletResponse response = mockMvc.perform(refreshRequest(refreshToken))
                .andExpect(status().isOk())
                .andReturn().getResponse();
        return new Tokens(extractField(response, "access_token"), extractField(response, "refresh_token"));
    }

    private String extractField(MockHttpServletResponse response, String field) throws Exception {
        JsonNode root = mapper.readTree(response.getContentAsString());
        return root.path("data").path(field).asText();
    }
}
