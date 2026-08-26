package com.vetremoto.billing.repository;

import com.vetremoto.billing.domain.UsageSnapshotMonthly;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UsageSnapshotMonthlyRepository extends JpaRepository<UsageSnapshotMonthly, UUID> {

    Optional<UsageSnapshotMonthly> findByTenantIdAndPeriod(UUID tenantId, LocalDate period);

    List<UsageSnapshotMonthly> findByTenantIdOrderByPeriodDesc(UUID tenantId);
}
