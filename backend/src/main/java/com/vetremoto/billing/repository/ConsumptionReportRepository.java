package com.vetremoto.billing.repository;

import com.vetremoto.billing.domain.ConsumptionReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ConsumptionReportRepository extends JpaRepository<ConsumptionReport, UUID> {

    List<ConsumptionReport> findByBatchId(UUID batchId);
}
