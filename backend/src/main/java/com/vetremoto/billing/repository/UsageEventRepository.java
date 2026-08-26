package com.vetremoto.billing.repository;

import com.vetremoto.billing.domain.UsageEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface UsageEventRepository extends JpaRepository<UsageEvent, UUID> {

    List<UsageEvent> findByTenantIdAndEventDateLessThanEqualOrderByEventDateAsc(UUID tenantId, LocalDate asOf);

    @Query("SELECT DISTINCT u.tenantId FROM UsageEvent u")
    List<UUID> findDistinctTenantIds();
}
