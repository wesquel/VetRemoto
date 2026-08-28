package com.vetremoto;

import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.List;
import java.util.UUID;
import java.util.function.Function;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Testes automatizados de RBAC (roadmap 5.1): garante que cada rota so responde
 * (nao {@code 403}) para os papeis autorizados, e nega ({@code 403}) para os
 * demais — cobrindo os 6 dominios da Fase 4 + identity + os endpoints de
 * observabilidade da Fase 5.
 *
 * <h3>Por que a maioria dos casos usa GET com UUID aleatorio</h3>
 * <p>Os Services resolvem o recurso ({@code findById}, 404 se nao existir) ANTES
 * de checar posse/propriedade — entao um UUID aleatorio nunca alcanca a checagem
 * de posse do Service, isolando o teste exclusivamente ao {@code @PreAuthorize}
 * do Controller: papel permitido -&gt; {@code 404} (recurso nao existe); papel
 * errado -&gt; {@code 403} (barrado antes mesmo do Service rodar).</p>
 *
 * <p>Para POSTs com corpo obrigatorio, o Spring resolve e valida o
 * {@code @RequestBody} ANTES do {@code @PreAuthorize} rodar — por isso os corpos
 * usados aqui sao sempre validos (senao um {@code 400} mascararia o resultado
 * do teste de papel).</p>
 */
class RbacBoundaryTest extends AbstractIntegrationTest {

    private static final String API = "/api/v1";

    @Autowired
    private TenantRepository tenantRepository;

    @Autowired
    private UserRepository userRepository;

    private UUID tenantId;
    private UUID citizenUserId;

    @BeforeEach
    void seedTenant() {
        Tenant tenant = tenantRepository.findBySlug("rbac-test").orElseGet(() -> {
            Tenant t = new Tenant();
            t.setName("Municipio de Teste RBAC");
            t.setSlug("rbac-test");
            t.setStatus(Tenant.TenantStatus.active);
            return tenantRepository.save(t);
        });
        tenantId = tenant.getId();

        // Um User real e necessario para os poucos casos de "caminho feliz" que
        // efetivamente persistem algo com FK para users (ex.: Tutor criado ao
        // registrar o primeiro pet) — os demais casos (gate 403/404) nao precisam.
        User citizenUser = userRepository.findByEmailIgnoreCaseAndTenantId("rbac-citizen@test.local", tenantId)
                .orElseGet(() -> {
                    User u = new User();
                    u.setTenantId(tenantId);
                    u.setFullName("Cidadao RBAC Test");
                    u.setEmail("rbac-citizen@test.local");
                    u.setStatus(User.UserStatus.active);
                    return userRepository.save(u);
                });
        citizenUserId = citizenUser.getId();
    }

    // ── Pets (4A) ────────────────────────────────────────────────────────────

    @Test
    void getPetById_citizenAllowed_returnsNotFoundNotForbidden() throws Exception {
        mockMvc.perform(get(API + "/pets/" + UUID.randomUUID()).with(citizen()))
                .andExpect(status().isNotFound());
    }

    @Test
    void listPets_municipalAdminBlocked() throws Exception {
        mockMvc.perform(get(API + "/pets").with(municipalAdmin()))
                .andExpect(status().isForbidden());
    }

    @Test
    void createPet_veterinarianBlocked() throws Exception {
        mockMvc.perform(post(API + "/pets").with(veterinarian())
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Rex","species":"dog"}"""))
                .andExpect(status().isForbidden());
    }

    @Test
    void createPet_citizenAllowed_returnsCreated() throws Exception {
        mockMvc.perform(post(API + "/pets").with(citizen())
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Rex","species":"dog"}"""))
                .andExpect(status().isCreated());
    }

    // ── Appointments / Consultations (4B) ────────────────────────────────────

    @Test
    void createAppointment_veterinarianBlocked() throws Exception {
        mockMvc.perform(post(API + "/appointments").with(veterinarian())
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"pet_id":"%s","reason_text":"Consulta de rotina","triage_classification":"routine","appointment_type":"on_demand"}
                                """.formatted(UUID.randomUUID())))
                .andExpect(status().isForbidden());
    }

    @Test
    void assignAppointment_citizenBlocked() throws Exception {
        mockMvc.perform(post(API + "/appointments/" + UUID.randomUUID() + "/assign").with(citizen()))
                .andExpect(status().isForbidden());
    }

    @Test
    void startConsultation_citizenBlocked() throws Exception {
        mockMvc.perform(post(API + "/consultations/" + UUID.randomUUID() + "/start").with(citizen()))
                .andExpect(status().isForbidden());
    }

    // ── Medical records / Prescriptions (4C) ─────────────────────────────────

    @Test
    void createMedicalRecord_citizenBlocked() throws Exception {
        mockMvc.perform(post(API + "/medical-records").with(citizen())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"consultation_id\":\"%s\"}".formatted(UUID.randomUUID())))
                .andExpect(status().isForbidden());
    }

    @Test
    void createMedicalRecord_veterinarianAllowed_returnsNotFoundNotForbidden() throws Exception {
        mockMvc.perform(post(API + "/medical-records").with(veterinarian())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"consultation_id\":\"%s\"}".formatted(UUID.randomUUID())))
                .andExpect(status().isNotFound());
    }

    // ── Billing (4D) ──────────────────────────────────────────────────────────

    @Test
    void createPlan_municipalAdminBlocked() throws Exception {
        mockMvc.perform(post(API + "/plans").with(municipalAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Plano X","min_lives":0,"base_price":100.00}"""))
                .andExpect(status().isForbidden());
    }

    @Test
    void createPlan_platformAdminAllowed_returnsCreated() throws Exception {
        mockMvc.perform(post(API + "/plans").with(platformAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Plano RBAC %s","min_lives":0,"base_price":100.00}""".formatted(UUID.randomUUID())))
                .andExpect(status().isCreated());
    }

    @Test
    void globalUsage_municipalManagerBlocked() throws Exception {
        mockMvc.perform(get(API + "/usage/global").with(municipalManager()))
                .andExpect(status().isForbidden());
    }

    @Test
    void globalUsage_platformAdminAllowed() throws Exception {
        mockMvc.perform(get(API + "/usage/global").with(platformAdmin()))
                .andExpect(status().isOk());
    }

    // ── LGPD (4E) ─────────────────────────────────────────────────────────────

    @Test
    void resolveDsr_citizenBlocked() throws Exception {
        mockMvc.perform(patch(API + "/data-subject-requests/" + UUID.randomUUID() + "/resolve").with(citizen())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"completed\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void resolveDsr_municipalAdminAllowed_returnsNotFoundNotForbidden() throws Exception {
        mockMvc.perform(patch(API + "/data-subject-requests/" + UUID.randomUUID() + "/resolve").with(municipalAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"completed\"}"))
                .andExpect(status().isNotFound());
    }

    // ── Auditoria (4F) + observabilidade (Fase 5) ────────────────────────────

    @Test
    void auditLogs_citizenBlocked() throws Exception {
        mockMvc.perform(get(API + "/audit-logs").with(citizen()))
                .andExpect(status().isForbidden());
    }

    @Test
    void auditLogs_municipalAdminBlocked() throws Exception {
        mockMvc.perform(get(API + "/audit-logs").with(municipalAdmin()))
                .andExpect(status().isForbidden());
    }

    @Test
    void auditLogs_auditorAllowed() throws Exception {
        mockMvc.perform(get(API + "/audit-logs").with(auditor()))
                .andExpect(status().isOk());
    }

    @Test
    void prometheusMetrics_citizenBlocked() throws Exception {
        mockMvc.perform(get("/actuator/prometheus").with(citizen()))
                .andExpect(status().isForbidden());
    }

    @Test
    void prometheusMetrics_platformAdminAllowed() throws Exception {
        mockMvc.perform(get("/actuator/prometheus").with(platformAdmin()))
                .andExpect(status().isOk());
    }

    // ── Gestao de usuarios/papeis (Bloco C) ──────────────────────────────────

    @Test
    void listUsers_citizenBlocked() throws Exception {
        mockMvc.perform(get(API + "/users").with(citizen()))
                .andExpect(status().isForbidden());
    }

    @Test
    void listUsers_municipalAdminAllowed() throws Exception {
        mockMvc.perform(get(API + "/users").with(municipalAdmin()))
                .andExpect(status().isOk());
    }

    @Test
    void createUser_citizenBlocked() throws Exception {
        mockMvc.perform(post(API + "/users").with(citizen())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"full_name":"Fulano","email":"fulano@test.local","password":"Senha@123","role_code":"municipal_manager"}"""))
                .andExpect(status().isForbidden());
    }

    @Test
    void createUser_municipalAdminGrantingGlobalRole_blocked() throws Exception {
        // Escalada de privilegio: admin municipal nunca pode criar um usuario
        // com papel de escopo global (platform_admin/auditor/support).
        mockMvc.perform(post(API + "/users").with(municipalAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"full_name":"Escalada","email":"escalada-%s@test.local","password":"Senha@123","role_code":"platform_admin"}"""
                                .formatted(UUID.randomUUID())))
                .andExpect(status().isForbidden());
    }

    @Test
    void grantRole_municipalAdminGrantingGlobalRoleToOwnTenantUser_blocked() throws Exception {
        mockMvc.perform(post(API + "/users/" + citizenUserId + "/roles").with(municipalAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role_code\":\"platform_admin\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void getUser_crossTenantAccess_returnsNotFoundNotForbidden() throws Exception {
        // Isolamento de tenant aplicado em codigo (users nao tem RLS): um admin
        // municipal tentando ver um usuario de OUTRO tenant recebe 404, nao 403 —
        // nao revela que a conta existe em outro municipio.
        mockMvc.perform(get(API + "/users/" + citizenUserId).with(withRole("municipal_admin", UUID.randomUUID(), UUID.randomUUID(), false)))
                .andExpect(status().isNotFound());
    }

    @Test
    void disableMfa_citizenBlocked() throws Exception {
        mockMvc.perform(post(API + "/users/" + UUID.randomUUID() + "/mfa/disable").with(citizen()))
                .andExpect(status().isForbidden());
    }

    @Test
    void listRoles_municipalAdminAllowed() throws Exception {
        mockMvc.perform(get(API + "/roles").with(municipalAdmin()))
                .andExpect(status().isOk());
    }

    // ── Identity: rota autenticada sem restricao de papel ────────────────────

    @Test
    void authMe_anyAuthenticatedRoleAllowed() throws Exception {
        mockMvc.perform(get(API + "/auth/me").with(citizen()))
                .andExpect(status().is(org.hamcrest.Matchers.not(403)));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder get(String path) {
        return MockMvcRequestBuilders.get(path);
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder post(String path) {
        return MockMvcRequestBuilders.post(path);
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder patch(String path) {
        return MockMvcRequestBuilders.patch(path);
    }

    private RequestPostProcessor citizen() {
        // Unico papel com um User real por tras do 'sub' — e o unico caso de
        // "caminho feliz" que persiste algo com FK para users (Tutor no 1o pet).
        return withRole("citizen", citizenUserId, tenantId, false);
    }

    private RequestPostProcessor veterinarian() {
        return withRole("veterinarian", UUID.randomUUID(), tenantId, false);
    }

    private RequestPostProcessor municipalAdmin() {
        return withRole("municipal_admin", UUID.randomUUID(), tenantId, false);
    }

    private RequestPostProcessor municipalManager() {
        return withRole("municipal_manager", UUID.randomUUID(), tenantId, false);
    }

    private RequestPostProcessor auditor() {
        return withRole("auditor", UUID.randomUUID(), null, true);
    }

    private RequestPostProcessor platformAdmin() {
        return withRole("platform_admin", UUID.randomUUID(), null, true);
    }

    private RequestPostProcessor withRole(String role, UUID subjectUserId, UUID scopedTenantId, boolean isGlobalScope) {
        List<GrantedAuthority> authorities = List.of(new SimpleGrantedAuthority("ROLE_" + role));
        Function<Jwt.Builder, Jwt.Builder> claims = builder -> {
            builder.subject(subjectUserId.toString())
                    .claim("roles", List.of(role))
                    .claim("is_global_scope", isGlobalScope);
            if (scopedTenantId != null) {
                builder.claim("tenant_id", scopedTenantId.toString());
            }
            return builder;
        };
        return jwt().jwt(jwtBuilder -> claims.apply(jwtBuilder)).authorities(authorities);
    }
}
