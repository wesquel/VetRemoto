package com.vetremoto.billing.service;

import com.vetremoto.billing.domain.Contract;
import com.vetremoto.billing.domain.Invoice;
import com.vetremoto.billing.domain.UsageEvent;
import com.vetremoto.billing.domain.UsageEventType;
import com.vetremoto.billing.domain.UsageSnapshotMonthly;
import com.vetremoto.billing.dto.GlobalUsageResponse;
import com.vetremoto.billing.event.BillingLimitAlertEvent;
import com.vetremoto.billing.repository.ContractRepository;
import com.vetremoto.billing.repository.InvoiceRepository;
import com.vetremoto.billing.repository.PlanRepository;
import com.vetremoto.billing.repository.UsageEventRepository;
import com.vetremoto.billing.repository.UsageSnapshotMonthlyRepository;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Fechamento de uso e faturamento — implementado como {@code @Scheduled} local
 * (Postgres apenas), conforme decidido: o roadmap permite Lambda OU Spring
 * Scheduling, e nao ha AWS disponivel neste ambiente.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UsageService {

    private final UsageEventRepository usageEventRepository;
    private final UsageSnapshotMonthlyRepository snapshotRepository;
    private final ContractRepository contractRepository;
    private final PlanRepository planRepository;
    private final InvoiceRepository invoiceRepository;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional(readOnly = true)
    public int computeActiveLivesAsOf(UUID tenantId, LocalDate asOf) {
        List<UsageEvent> events =
                usageEventRepository.findByTenantIdAndEventDateLessThanEqualOrderByEventDateAsc(tenantId, asOf);
        Map<UUID, UsageEventType> lastStatusByPet = new LinkedHashMap<>();
        for (UsageEvent event : events) {
            lastStatusByPet.put(event.getPetId(), event.getEventType());
        }
        return (int) lastStatusByPet.values().stream().filter(t -> t == UsageEventType.activated).count();
    }

    @Transactional(readOnly = true)
    public UsageSnapshotMonthly getSnapshot(UUID tenantId, LocalDate period) {
        return snapshotRepository.findByTenantIdAndPeriod(tenantId, period.withDayOfMonth(1))
                .orElseThrow(() -> new BusinessRuleException("Nenhum snapshot para o periodo informado."));
    }

    @Transactional(readOnly = true)
    public List<UsageSnapshotMonthly> history(UUID tenantId) {
        return snapshotRepository.findByTenantIdOrderByPeriodDesc(tenantId);
    }

    @Transactional(readOnly = true)
    public GlobalUsageResponse globalUsage() {
        List<UUID> tenantIds = usageEventRepository.findDistinctTenantIds();
        long activeLives = 0;
        BigDecimal mrr = BigDecimal.ZERO;
        for (UUID tenantId : tenantIds) {
            activeLives += computeActiveLivesAsOf(tenantId, LocalDate.now());
            Contract current = contractRepository.findByTenantIdAndIsCurrentTrue(tenantId).orElse(null);
            if (current != null) {
                mrr = mrr.add(planRepository.findById(current.getPlanId())
                        .map(p -> p.getBasePrice())
                        .orElse(BigDecimal.ZERO));
            }
        }
        return new GlobalUsageResponse(tenantIds.size(), activeLives, mrr, List.of());
    }

    /** Job diario: recalcula vidas ativas do mes corrente para todos os tenants com contrato. */
    @Scheduled(cron = "${vetremoto.billing.daily-job-cron:0 0 3 * * *}")
    public void runDailyUsageJob() {
        TenantContext.runAsGlobalSystem(this::closeCurrentMonthSnapshotForAllTenants);
    }

    /**
     * Nota: chamada via {@code this::...} pelo metodo {@code @Scheduled} — auto-invocacao
     * nao passa pelo proxy AOP, entao um {@code @Transactional} aqui seria inerte. A
     * correcao vem de cada chamada de repositorio (Spring Data) ter sua propria
     * transacao, todas cobertas por {@code is_global_scope=true} (RLS de escopo duplo
     * em todas as tabelas deste servico) — setado pelo {@link TenantContext#runAsGlobalSystem}.
     */
    void closeCurrentMonthSnapshotForAllTenants() {
        LocalDate period = LocalDate.now().withDayOfMonth(1);
        for (Contract contract : allCurrentContracts()) {
            upsertSnapshot(contract, period);
        }
    }

    private void upsertSnapshot(Contract contract, LocalDate period) {
        UUID tenantId = contract.getTenantId();
        int activeLives = computeActiveLivesAsOf(tenantId, LocalDate.now());
        BigDecimal amountDue = planRepository.findById(contract.getPlanId())
                .map(p -> p.getBasePrice())
                .orElse(BigDecimal.ZERO);

        UsageSnapshotMonthly snapshot = snapshotRepository.findByTenantIdAndPeriod(tenantId, period)
                .orElseGet(UsageSnapshotMonthly::new);
        snapshot.setTenantId(tenantId);
        snapshot.setPeriod(period);
        snapshot.setActiveLivesCount(activeLives);
        snapshot.setContractedLives(contract.getContractedLives());
        snapshot.setAmountDue(amountDue);
        snapshotRepository.save(snapshot);

        int percent = contract.getContractedLives() == 0 ? 0
                : (activeLives * 100) / contract.getContractedLives();
        if (percent >= 80) {
            eventPublisher.publishEvent(new BillingLimitAlertEvent(
                    tenantId, activeLives, contract.getContractedLives(), percent));
        }
    }

    /** Job mensal: fecha o snapshot do mes anterior e gera a fatura. */
    @Scheduled(cron = "${vetremoto.billing.monthly-job-cron:0 0 4 1 * *}")
    public void runMonthlyCloseJob() {
        TenantContext.runAsGlobalSystem(this::closePreviousMonthAndInvoice);
    }

    void closePreviousMonthAndInvoice() {
        LocalDate previousPeriod = LocalDate.now().minusMonths(1).withDayOfMonth(1);
        for (Contract contract : allCurrentContracts()) {
            snapshotRepository.findByTenantIdAndPeriod(contract.getTenantId(), previousPeriod)
                    .filter(s -> s.getStatus() == UsageSnapshotMonthly.SnapshotStatus.open)
                    .ifPresent(this::closeAndInvoice);
        }
    }

    private void closeAndInvoice(UsageSnapshotMonthly snapshot) {
        snapshot.setStatus(UsageSnapshotMonthly.SnapshotStatus.closed);
        snapshot.setClosedAt(OffsetDateTime.now());
        snapshotRepository.save(snapshot);

        Invoice invoice = new Invoice();
        invoice.setTenantId(snapshot.getTenantId());
        invoice.setUsageSnapshotId(snapshot.getId());
        invoice.setAmount(snapshot.getAmountDue());
        invoice.setDueDate(snapshot.getPeriod().plusMonths(1).withDayOfMonth(10));
        invoiceRepository.save(invoice);
        log.info("Fatura gerada: tenant={}, periodo={}, valor={}",
                snapshot.getTenantId(), snapshot.getPeriod(), snapshot.getAmountDue());
    }

    private List<Contract> allCurrentContracts() {
        return contractRepository.findAll().stream().filter(Contract::isCurrent).toList();
    }
}
