package com.vetremoto;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vetremoto.appointment.domain.AvailabilityStatus;
import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.appointment.repository.VeterinarianRepository;
import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.repository.UserRepository;
import com.vetremoto.shared.tenant.TenantContext;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Fluxo FIFO da fila de atendimento: "Chamar proximo" (veterinario), posicao /
 * pessoas a frente (cidadao) e "Entrar no atendimento" (cidadao chamado).
 */
class AppointmentQueueCallTest extends AbstractIntegrationTest {

    private static final String API = "/api/v1";
    private final ObjectMapper mapper = new ObjectMapper();

    @Autowired private TenantRepository tenantRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private VeterinarianRepository veterinarianRepository;

    private UUID tenantId;
    private UUID vetUserId;

    @BeforeEach
    void seed() {
        // Tenant NOVO por teste: a fila e escopada por tenant e os testes de
        // integracao commitam de verdade (sem rollback) — um tenant reaproveitado
        // deixaria appointments 'queued' de um teste vazando pro outro.
        Tenant tenant = new Tenant();
        tenant.setName("Municipio Fila");
        tenant.setSlug("queue-call-test-" + UUID.randomUUID());
        tenant.setStatus(Tenant.TenantStatus.active);
        tenantId = tenantRepository.save(tenant).getId();

        User vetUser = newUser("queue-vet");
        vetUserId = vetUser.getId();

        // Perfil de veterinario (crmv + disponibilidade) — exigido por currentVeterinarian().
        TenantContext.set(tenantId);
        try {
            Veterinarian vet = new Veterinarian();
            vet.setTenantId(tenantId);
            vet.setUserId(vetUserId);
            vet.setCrmv("CRMV-TEST-" + UUID.randomUUID());
            vet.setAvailabilityStatus(AvailabilityStatus.available);
            veterinarianRepository.save(vet);
        } finally {
            TenantContext.clear();
        }
    }

    @Test
    void callNext_takesFifoHead_andQueueShiftsForTheRest() throws Exception {
        UUID citizenA = newUser("queue-a").getId();
        UUID citizenB = newUser("queue-b").getId();
        UUID petA = createPet(citizenA, "Rex");
        UUID petB = createPet(citizenB, "Bidu");
        UUID apptA = createOnDemandAppointment(citizenA, petA);
        Thread.sleep(5); // garante created_at distinto (FIFO)
        UUID apptB = createOnDemandAppointment(citizenB, petB);

        // B, no fim da fila: 1 pessoa a frente.
        mockMvc.perform(get(API + "/appointments/" + apptB + "/queue-status").with(citizen(citizenB)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.people_ahead").value(1))
                .andExpect(jsonPath("$.data.position").value(2))
                .andExpect(jsonPath("$.data.estimated_wait_minutes").doesNotExist());

        // Vet chama o proximo -> pega A (mais antigo).
        mockMvc.perform(post(API + "/appointments/queue/call-next").with(vet()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(apptA.toString()))
                .andExpect(jsonPath("$.data.status").value("awaiting_citizen"))
                .andExpect(jsonPath("$.data.vet_id").isNotEmpty());

        // A: e a sua vez, com prazo.
        mockMvc.perform(get(API + "/appointments/" + apptA + "/queue-status").with(citizen(citizenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("awaiting_citizen"))
                .andExpect(jsonPath("$.data.accept_deadline").isNotEmpty());

        // B subiu para o 1o lugar.
        mockMvc.perform(get(API + "/appointments/" + apptB + "/queue-status").with(citizen(citizenB)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.people_ahead").value(0))
                .andExpect(jsonPath("$.data.position").value(1));
    }

    @Test
    void callNext_emptyQueue_returns422() throws Exception {
        mockMvc.perform(post(API + "/appointments/queue/call-next").with(vet()))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message", containsString("ninguem na fila")));
    }

    @Test
    void join_beforeBeingCalled_returns422() throws Exception {
        UUID citizen = newUser("queue-join-early").getId();
        UUID pet = createPet(citizen, "Rex");
        UUID appt = createOnDemandAppointment(citizen, pet);

        mockMvc.perform(post(API + "/appointments/" + appt + "/join").with(citizen(citizen)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void join_afterBeingCalled_startsTheConsultation() throws Exception {
        UUID citizen = newUser("queue-join-ok").getId();
        UUID pet = createPet(citizen, "Rex");
        UUID appt = createOnDemandAppointment(citizen, pet);

        mockMvc.perform(post(API + "/appointments/queue/call-next").with(vet()))
                .andExpect(status().isOk());

        mockMvc.perform(post(API + "/appointments/" + appt + "/join").with(citizen(citizen)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("in_progress"));

        mockMvc.perform(get(API + "/consultations/by-appointment/" + appt).with(citizen(citizen)))
                .andExpect(status().isOk());
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private User newUser(String prefix) {
        User u = new User();
        u.setTenantId(tenantId);
        u.setFullName("Teste Fila");
        u.setEmail("%s-%s@test.local".formatted(prefix, UUID.randomUUID()));
        u.setStatus(User.UserStatus.active);
        return userRepository.save(u);
    }

    private UUID createPet(UUID citizenUserId, String name) throws Exception {
        String body = mockMvc.perform(post(API + "/pets").with(citizen(citizenUserId))
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"%s\",\"species\":\"dog\"}".formatted(name)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(mapper.readTree(body).path("data").path("id").asText());
    }

    private UUID createOnDemandAppointment(UUID citizenUserId, UUID petId) throws Exception {
        String body = mockMvc.perform(post(API + "/appointments").with(citizen(citizenUserId))
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"pet_id":"%s","reason_text":"Consulta de rotina","triage_classification":"routine","appointment_type":"on_demand"}
                                """.formatted(petId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(mapper.readTree(body).path("data").path("id").asText());
    }

    private MockHttpServletRequestBuilder get(String path) {
        return MockMvcRequestBuilders.get(path);
    }

    private MockHttpServletRequestBuilder post(String path) {
        return MockMvcRequestBuilders.post(path);
    }

    private RequestPostProcessor citizen(UUID userId) {
        return withRole("citizen", userId);
    }

    private RequestPostProcessor vet() {
        return withRole("veterinarian", vetUserId);
    }

    private RequestPostProcessor withRole(String role, UUID userId) {
        List<GrantedAuthority> authorities = List.of(new SimpleGrantedAuthority("ROLE_" + role));
        return jwt().jwt(b -> b.subject(userId.toString())
                        .claim("roles", List.of(role))
                        .claim("is_global_scope", false)
                        .claim("tenant_id", tenantId.toString()))
                .authorities(authorities);
    }
}
