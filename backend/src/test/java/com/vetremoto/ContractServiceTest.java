package com.vetremoto;

import com.vetremoto.billing.domain.Contract;
import com.vetremoto.billing.domain.Plan;
import com.vetremoto.billing.dto.CreateContractRequest;
import com.vetremoto.billing.repository.ContractRepository;
import com.vetremoto.billing.repository.PlanRepository;
import com.vetremoto.billing.service.ContractService;
import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.tenant.TenantContext;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

/**
 * Testes de integracao (Postgres real) do {@link ContractService}.
 *
 * <p>O teste central desta classe ({@link #createOrChangePlan_secondCallDoesNotThrow_flushOrderingRegression})
 * e uma regressao direta de um bug real: a segunda troca de plano de um tenant
 * ({@code createOrChangePlan} chamado de novo sobre um tenant que ja tem contrato
 * vigente) sempre respondia 500, causado pelo Hibernate ordenar o flush automatico
 * por tipo de operacao (todos os INSERTs antes de todos os UPDATEs) e nao pela ordem
 * das chamadas — o INSERT do contrato novo rodava antes do UPDATE que desativa o
 * antigo, colidindo com o indice unico parcial que garante um unico
 * {@code is_current=true} por tenant. So foi pego por teste manual com curl; nada
 * automatizado cobria o segundo {@code createOrChangePlan} da mesma suite.</p>
 */
class ContractServiceTest extends AbstractIntegrationTest {

    @Autowired
    private ContractService contractService;

    @Autowired
    private ContractRepository contractRepository;

    @Autowired
    private PlanRepository planRepository;

    @Autowired
    private TenantRepository tenantRepository;

    private UUID tenantId;
    private UUID planId;

    @BeforeEach
    void seedTenantAndPlan() {
        String unique = UUID.randomUUID().toString().substring(0, 8);

        Tenant tenant = new Tenant();
        tenant.setName("Municipio Contract Test " + unique);
        tenant.setSlug("contract-test-" + unique);
        tenant.setStatus(Tenant.TenantStatus.active);
        tenantId = tenantRepository.save(tenant).getId();

        Plan plan = new Plan();
        plan.setName("Plano Contract Test " + unique);
        plan.setMinLives(0);
        plan.setMaxLives(1000);
        plan.setBasePrice(new BigDecimal("100.00"));
        planId = planRepository.save(plan).getId();

        // Necessario para o TenantTransactionInterceptor emitir o SET LOCAL correto
        // e as policies de RLS de 'contracts' deixarem o tenant enxergar seus proprios dados.
        TenantContext.set(tenantId);
        TenantContext.setGlobalScope(false);
    }

    @AfterEach
    void clearTenantContext() {
        TenantContext.clear();
    }

    @Test
    void createOrChangePlan_firstCall_createsCurrentContract() {
        Contract created = contractService.createOrChangePlan(
                tenantId, new CreateContractRequest(planId, 100, LocalDate.of(2026, 1, 1)));

        assertThat(created.getId()).isNotNull();
        assertThat(created.isCurrent()).isTrue();
        assertThat(created.getEndDate()).isNull();
        assertThat(contractService.currentOf(tenantId).getId()).isEqualTo(created.getId());
    }

    @Test
    void createOrChangePlan_secondCallDoesNotThrow_flushOrderingRegression() {
        Contract first = contractService.createOrChangePlan(
                tenantId, new CreateContractRequest(planId, 100, LocalDate.of(2026, 1, 1)));

        LocalDate secondStart = LocalDate.of(2026, 6, 1);

        // Antes do fix, esta segunda chamada estourava DataIntegrityViolationException
        // (violacao do indice unico parcial idx_contracts_one_current_per_tenant) porque
        // o INSERT do contrato novo era flushado antes do UPDATE que desliga is_current
        // do antigo. Aqui garantimos que NAO lanca.
        Contract second = assertDoesNotThrow(() -> contractService.createOrChangePlan(
                tenantId, new CreateContractRequest(planId, 200, secondStart)));

        Contract firstReloaded = contractRepository.findById(first.getId()).orElseThrow();
        assertThat(firstReloaded.isCurrent()).isFalse();
        assertThat(firstReloaded.getEndDate()).isEqualTo(secondStart.minusDays(1));

        assertThat(second.isCurrent()).isTrue();
        assertThat(second.getEndDate()).isNull();
        assertThat(second.getContractedLives()).isEqualTo(200);

        // Exatamente um contrato vigente por tenant, sempre.
        assertThat(contractService.currentOf(tenantId).getId()).isEqualTo(second.getId());
    }

    @Test
    void createOrChangePlan_thirdCall_alsoDoesNotThrow_notJustTheSecond() {
        contractService.createOrChangePlan(tenantId, new CreateContractRequest(planId, 100, LocalDate.of(2026, 1, 1)));
        contractService.createOrChangePlan(tenantId, new CreateContractRequest(planId, 200, LocalDate.of(2026, 3, 1)));
        Contract third = assertDoesNotThrow(() -> contractService.createOrChangePlan(
                tenantId, new CreateContractRequest(planId, 300, LocalDate.of(2026, 6, 1))));

        assertThat(third.isCurrent()).isTrue();
        List<Contract> history = contractService.history(tenantId);
        assertThat(history).hasSize(3);
        // Exatamente um vigente entre os tres.
        assertThat(history.stream().filter(Contract::isCurrent).count()).isEqualTo(1);
    }

    @Test
    void history_returnsAllContractsOrderedByStartDateDescending() {
        contractService.createOrChangePlan(tenantId, new CreateContractRequest(planId, 100, LocalDate.of(2026, 1, 1)));
        contractService.createOrChangePlan(tenantId, new CreateContractRequest(planId, 200, LocalDate.of(2026, 3, 1)));
        contractService.createOrChangePlan(tenantId, new CreateContractRequest(planId, 300, LocalDate.of(2026, 6, 1)));

        List<Contract> history = contractService.history(tenantId);

        assertThat(history).hasSize(3);
        assertThat(history.get(0).getStartDate()).isEqualTo(LocalDate.of(2026, 6, 1));
        assertThat(history.get(1).getStartDate()).isEqualTo(LocalDate.of(2026, 3, 1));
        assertThat(history.get(2).getStartDate()).isEqualTo(LocalDate.of(2026, 1, 1));
    }

    @Test
    void currentOf_withNoContract_throwsBusinessRuleException() {
        UUID tenantWithoutContract = tenantId;
        // Nenhum createOrChangePlan foi chamado para este tenant nesta execucao.
        assertThatThrownBy(() -> contractService.currentOf(tenantWithoutContract))
                .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void upgradeOrDowngrade_endsCurrentContractAndStartsNewOneToday() {
        contractService.createOrChangePlan(tenantId, new CreateContractRequest(planId, 100, LocalDate.of(2020, 1, 1)));

        Contract upgraded = assertDoesNotThrow(
                () -> contractService.upgradeOrDowngrade(tenantId, planId, 500));

        assertThat(upgraded.isCurrent()).isTrue();
        assertThat(upgraded.getContractedLives()).isEqualTo(500);
        assertThat(upgraded.getStartDate()).isEqualTo(LocalDate.now());
        assertThat(contractService.currentOf(tenantId).getId()).isEqualTo(upgraded.getId());
    }
}
