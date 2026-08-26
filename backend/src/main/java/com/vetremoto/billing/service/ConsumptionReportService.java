package com.vetremoto.billing.service;

import com.vetremoto.billing.domain.ConsumptionReport;
import com.vetremoto.billing.repository.ConsumptionReportRepository;
import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.shared.security.SecurityUtils;
import com.vetremoto.shared.util.IdGenerator;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ConsumptionReportService {

    private final ConsumptionReportRepository consumptionReportRepository;
    private final TenantRepository tenantRepository;

    /**
     * MVP: gera e "envia" (log local, sem SMTP real) de forma sincrona — o roadmap
     * pede assincrono via Lambda, indisponivel neste ambiente. Status fica sempre
     * {@code sent} nesta implementacao local.
     */
    @Transactional
    public List<ConsumptionReport> generateBatch(LocalDate period, List<UUID> requestedTenantIds) {
        UUID batchId = IdGenerator.newId();
        List<UUID> tenantIds = (requestedTenantIds == null || requestedTenantIds.isEmpty())
                ? tenantRepository.findAll().stream().map(Tenant::getId).toList()
                : requestedTenantIds;

        return tenantIds.stream().map(tenantId -> {
            Tenant tenant = tenantRepository.findById(tenantId).orElse(null);
            ConsumptionReport report = new ConsumptionReport();
            report.setTenantId(tenantId);
            report.setBatchId(batchId);
            report.setPeriod(period);
            report.setGeneratedBy(SecurityUtils.getCurrentUserId());
            String destinationEmail = (tenant != null && tenant.getManagerEmail() != null)
                    ? tenant.getManagerEmail()
                    : "sem-email-cadastrado@vetremoto.local";
            report.setSentToEmail(destinationEmail);
            report.setStatus(ConsumptionReport.ReportStatus.sent);
            return consumptionReportRepository.save(report);
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<ConsumptionReport> findByBatch(UUID batchId) {
        return consumptionReportRepository.findByBatchId(batchId);
    }
}
