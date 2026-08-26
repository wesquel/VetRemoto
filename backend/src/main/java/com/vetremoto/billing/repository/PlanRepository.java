package com.vetremoto.billing.repository;

import com.vetremoto.billing.domain.Plan;
import com.vetremoto.billing.domain.PlanVisibility;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PlanRepository extends JpaRepository<Plan, UUID> {

    List<Plan> findByVisibility(PlanVisibility visibility);
}
