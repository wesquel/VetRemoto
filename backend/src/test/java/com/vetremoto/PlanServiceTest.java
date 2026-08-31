package com.vetremoto;

import com.vetremoto.billing.domain.Plan;
import com.vetremoto.billing.domain.PlanVisibility;
import com.vetremoto.billing.dto.CreatePlanRequest;
import com.vetremoto.billing.dto.UpdatePlanRequest;
import com.vetremoto.billing.repository.PlanRepository;
import com.vetremoto.billing.service.PlanService;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Testes de integracao (Postgres real) do {@link PlanService}: a validacao de
 * faixa de vidas que espelha o CHECK do banco ({@code ck_plans_lives_range} --
 * {@code max_lives IS NULL OR max_lives > min_lives}), e o CRUD basico.
 */
class PlanServiceTest extends AbstractIntegrationTest {

    @Autowired
    private PlanService planService;

    @Autowired
    private PlanRepository planRepository;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    // ── create: validacao de faixa de vidas ─────────────────────────────────

    @Test
    void create_withMaxGreaterThanMin_succeeds() {
        Plan plan = planService.create(newPlanRequest(0, 100));

        assertThat(plan.getId()).isNotNull();
        assertThat(plan.getMinLives()).isEqualTo(0);
        assertThat(plan.getMaxLives()).isEqualTo(100);
        assertThat(plan.getVisibility()).isEqualTo(PlanVisibility.available);
    }

    @Test
    void create_withMaxEqualToMin_throwsBusinessRuleException() {
        // Espelha ck_plans_lives_range: max_lives > min_lives, nao >=.
        assertThatThrownBy(() -> planService.create(newPlanRequest(50, 50)))
                .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void create_withMaxLessThanMin_throwsBusinessRuleException() {
        assertThatThrownBy(() -> planService.create(newPlanRequest(100, 50)))
                .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void create_withNullMaxLives_isUnlimitedAndAlwaysValid() {
        Plan plan = planService.create(new CreatePlanRequest(
                "Plano Ilimitado " + UUID.randomUUID(), 500, null, null, new BigDecimal("999.00"), null));

        assertThat(plan.getMaxLives()).isNull();
    }

    // ── update: validacao de faixa de vidas ─────────────────────────────────

    @Test
    void update_maxLivesGreaterThanExistingMin_succeeds() {
        Plan plan = planService.create(newPlanRequest(10, 100));

        Plan updated = planService.update(plan.getId(),
                new UpdatePlanRequest(200, null, null, null, null));

        assertThat(updated.getMaxLives()).isEqualTo(200);
        // Campos nao enviados (null) permanecem inalterados.
        assertThat(updated.getMinLives()).isEqualTo(10);
        assertThat(updated.getBasePrice()).isEqualByComparingTo(plan.getBasePrice());
    }

    @Test
    void update_maxLivesNotGreaterThanExistingMin_throws() {
        Plan plan = planService.create(newPlanRequest(10, 100));

        assertThatThrownBy(() -> planService.update(plan.getId(),
                new UpdatePlanRequest(10, null, null, null, null)))
                .isInstanceOf(BusinessRuleException.class);

        // Nao deve ter persistido a alteracao invalida.
        Plan reloaded = planRepository.findById(plan.getId()).orElseThrow();
        assertThat(reloaded.getMaxLives()).isEqualTo(100);
    }

    @Test
    void update_onlyVisibility_leavesOtherFieldsUntouched() {
        Plan plan = planService.create(newPlanRequest(0, 100));

        Plan updated = planService.update(plan.getId(),
                new UpdatePlanRequest(null, null, null, PlanVisibility.legacy, null));

        assertThat(updated.getVisibility()).isEqualTo(PlanVisibility.legacy);
        assertThat(updated.getMaxLives()).isEqualTo(100);
        assertThat(updated.getMinLives()).isEqualTo(0);
    }

    @Test
    void update_unknownId_throwsResourceNotFoundException() {
        assertThatThrownBy(() -> planService.update(UUID.randomUUID(),
                new UpdatePlanRequest(100, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void update_basePriceAndInternalNotes_areApplied() {
        Plan plan = planService.create(newPlanRequest(0, 100));

        Plan updated = planService.update(plan.getId(),
                new UpdatePlanRequest(null, null, new BigDecimal("250.50"), null, "nota interna"));

        assertThat(updated.getBasePrice()).isEqualByComparingTo("250.50");
        assertThat(updated.getInternalNotes()).isEqualTo("nota interna");
    }

    // ── list: visibilidade por escopo ────────────────────────────────────────

    @Test
    void list_globalScope_returnsAllPlansIncludingLegacy() {
        Plan available = planService.create(newPlanRequest(0, 100));
        Plan legacy = planService.create(newPlanRequest(0, 200));
        planService.update(legacy.getId(), new UpdatePlanRequest(null, null, null, PlanVisibility.legacy, null));

        authenticateAs(true);
        List<Plan> plans = planService.list();

        assertThat(plans).extracting(Plan::getId)
                .contains(available.getId(), legacy.getId());
    }

    @Test
    void list_tenantScope_excludesLegacyPlans() {
        Plan available = planService.create(newPlanRequest(0, 100));
        Plan legacy = planService.create(newPlanRequest(0, 200));
        planService.update(legacy.getId(), new UpdatePlanRequest(null, null, null, PlanVisibility.legacy, null));

        authenticateAs(false);
        List<Plan> plans = planService.list();

        assertThat(plans).extracting(Plan::getId).contains(available.getId());
        assertThat(plans).extracting(Plan::getId).doesNotContain(legacy.getId());
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private CreatePlanRequest newPlanRequest(int minLives, int maxLives) {
        return new CreatePlanRequest(
                "Plano Test " + UUID.randomUUID(), minLives, maxLives, null, new BigDecimal("100.00"), null);
    }

    /** Popula o SecurityContext com um JWT minimo -- suficiente para SecurityUtils.isGlobalScope(). */
    private void authenticateAs(boolean isGlobalScope) {
        Jwt jwt = Jwt.withTokenValue("test-token")
                .header("alg", "none")
                .subject(UUID.randomUUID().toString())
                .claim("is_global_scope", isGlobalScope)
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(3600))
                .build();
        List<GrantedAuthority> authorities = List.of(new SimpleGrantedAuthority("ROLE_platform_admin"));
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt, authorities));
    }
}
