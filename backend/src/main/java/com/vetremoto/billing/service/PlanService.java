package com.vetremoto.billing.service;

import com.vetremoto.billing.domain.Plan;
import com.vetremoto.billing.domain.PlanVisibility;
import com.vetremoto.billing.dto.CreatePlanRequest;
import com.vetremoto.billing.dto.UpdatePlanRequest;
import com.vetremoto.billing.repository.PlanRepository;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PlanService {

    private final PlanRepository planRepository;

    @Transactional(readOnly = true)
    public List<Plan> list() {
        // platform_admin ve todos; municipal_manager so os "available" (ver roadmap 4D).
        if (SecurityUtils.isGlobalScope()) {
            return planRepository.findAll();
        }
        return planRepository.findByVisibility(PlanVisibility.available);
    }

    @Transactional
    public Plan create(CreatePlanRequest request) {
        assertLivesRange(request.minLives(), request.maxLives());

        Plan plan = new Plan();
        plan.setName(request.name());
        plan.setMinLives(request.minLives());
        plan.setMaxLives(request.maxLives());
        plan.setMaxLivesPerTutor(request.maxLivesPerTutor());
        plan.setBasePrice(request.basePrice());
        plan.setInternalNotes(request.internalNotes());
        return planRepository.save(plan);
    }

    @Transactional
    public Plan update(UUID id, UpdatePlanRequest request) {
        Plan plan = planRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Plan", id));

        if (request.maxLives() != null) {
            assertLivesRange(plan.getMinLives(), request.maxLives());
            plan.setMaxLives(request.maxLives());
        }
        if (request.maxLivesPerTutor() != null) plan.setMaxLivesPerTutor(request.maxLivesPerTutor());
        if (request.basePrice() != null) plan.setBasePrice(request.basePrice());
        if (request.visibility() != null) plan.setVisibility(request.visibility());
        if (request.internalNotes() != null) plan.setInternalNotes(request.internalNotes());

        return planRepository.save(plan);
    }

    /** Espelha o CHECK do banco ({@code ck_plans_lives_range}) — falha limpo (422) em vez de 500 do Postgres. */
    private void assertLivesRange(int minLives, Integer maxLives) {
        if (maxLives != null && maxLives <= minLives) {
            throw new BusinessRuleException("O maximo de vidas deve ser maior que o minimo de vidas (%d).".formatted(minLives));
        }
    }
}
