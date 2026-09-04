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
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Regra de negocio da fila: um cidadao so pode ter UM atendimento ativo
 * (na fila ou em andamento) por vez, somando todos os seus pets. Sem isto da
 * pra abrir varias solicitacoes de uma vez e ocupar a fila em duplicidade.
 */
class AppointmentQueueRuleTest extends AbstractIntegrationTest {

    private static final String API = "/api/v1";
    private final ObjectMapper mapper = new ObjectMapper();

    @Autowired
    private TenantRepository tenantRepository;

    @Autowired
    private UserRepository userRepository;

    private UUID tenantId;
    private UUID citizenUserId;

    @BeforeEach
    void seed() {
        Tenant tenant = tenantRepository.findBySlug("queue-rule-test").orElseGet(() -> {
            Tenant t = new Tenant();
            t.setName("Municipio Regra de Fila");
            t.setSlug("queue-rule-test");
            t.setStatus(Tenant.TenantStatus.active);
            return tenantRepository.save(t);
        });
        tenantId = tenant.getId();

        // Um cidadao NOVO por teste (email unico): os testes de integracao aqui
        // commitam de verdade, entao um tutor reaproveitado carregaria pets e
        // atendimentos de um teste pro outro e contaminaria o estado da fila.
        User citizen = new User();
        citizen.setTenantId(tenantId);
        citizen.setFullName("Cidadao Regra de Fila");
        citizen.setEmail("queue-citizen-%s@test.local".formatted(UUID.randomUUID()));
        citizen.setStatus(User.UserStatus.active);
        citizenUserId = userRepository.save(citizen).getId();
    }

    @Test
    void secondRequestWhileFirstStillQueued_isRejected() throws Exception {
        UUID petId = createPet("Rex");

        mockMvc.perform(createAppointment(petId))
                .andExpect(status().isCreated());

        mockMvc.perform(createAppointment(petId))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message", containsString("ja possui um atendimento")));
    }

    @Test
    void secondRequestForAnotherPetOfSameTutor_isAlsoRejected() throws Exception {
        UUID firstPet = createPet("Rex");
        UUID secondPet = createPet("Bidu");

        mockMvc.perform(createAppointment(firstPet))
                .andExpect(status().isCreated());

        // Pet diferente, mesmo tutor — o limite e por cidadao, nao por pet.
        mockMvc.perform(createAppointment(secondPet))
                .andExpect(status().isUnprocessableEntity());
    }

    private UUID createPet(String name) throws Exception {
        String body = mockMvc.perform(MockMvcRequestBuilders.post(API + "/pets").with(citizen())
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"%s\",\"species\":\"dog\"}".formatted(name)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        JsonNode root = mapper.readTree(body);
        return UUID.fromString(root.path("data").path("id").asText());
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder createAppointment(UUID petId) {
        return MockMvcRequestBuilders.post(API + "/appointments").with(citizen())
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"pet_id":"%s","reason_text":"Consulta de rotina","triage_classification":"routine","appointment_type":"on_demand"}
                        """.formatted(petId));
    }

    private RequestPostProcessor citizen() {
        List<GrantedAuthority> authorities = List.of(new SimpleGrantedAuthority("ROLE_citizen"));
        return jwt().jwt(builder -> builder.subject(citizenUserId.toString())
                        .claim("roles", List.of("citizen"))
                        .claim("is_global_scope", false)
                        .claim("tenant_id", tenantId.toString()))
                .authorities(authorities);
    }
}
