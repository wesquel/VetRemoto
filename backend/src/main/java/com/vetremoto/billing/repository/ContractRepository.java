package com.vetremoto.billing.repository;

import com.vetremoto.billing.domain.Contract;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ContractRepository extends JpaRepository<Contract, UUID> {

    List<Contract> findByTenantIdOrderByStartDateDesc(UUID tenantId);

    Optional<Contract> findByTenantIdAndIsCurrentTrue(UUID tenantId);
}
