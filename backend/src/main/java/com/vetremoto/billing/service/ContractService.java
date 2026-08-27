package com.vetremoto.billing.service;

import com.vetremoto.billing.domain.Contract;
import com.vetremoto.billing.dto.CreateContractRequest;
import com.vetremoto.billing.repository.ContractRepository;
import com.vetremoto.shared.exception.BusinessRuleException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ContractService {

    private final ContractRepository contractRepository;

    @Transactional(readOnly = true)
    public List<Contract> history(UUID tenantId) {
        return contractRepository.findByTenantIdOrderByStartDateDesc(tenantId);
    }

    @Transactional(readOnly = true)
    public Contract currentOf(UUID tenantId) {
        return contractRepository.findByTenantIdAndIsCurrentTrue(tenantId)
                .orElseThrow(() -> new BusinessRuleException("Tenant nao possui contrato ativo."));
    }

    /**
     * Cria um novo contrato "current" — encerra o anterior. Nunca faz UPDATE dos campos de negocio.
     *
     * <p>{@code saveAndFlush} (não {@code save}) no contrato antigo é proposital: o Hibernate
     * ordena o flush automático por tipo de operação (todos os INSERTs antes dos UPDATEs),
     * não pela ordem das chamadas — sem forçar o flush aqui, o INSERT do contrato novo roda
     * antes do UPDATE que desativa o antigo e colide com o índice único parcial
     * {@code idx_contracts_one_current_per_tenant} (só uma linha com is_current=true por tenant).</p>
     */
    @Transactional
    public Contract createOrChangePlan(UUID tenantId, CreateContractRequest request) {
        contractRepository.findByTenantIdAndIsCurrentTrue(tenantId).ifPresent(current -> {
            current.setCurrent(false);
            current.setEndDate(request.startDate().minusDays(1));
            contractRepository.saveAndFlush(current);
        });

        Contract contract = new Contract();
        contract.setTenantId(tenantId);
        contract.setPlanId(request.planId());
        contract.setContractedLives(request.contractedLives());
        contract.setStartDate(request.startDate());
        contract.setCurrent(true);
        return contractRepository.save(contract);
    }

    /** Upgrade/downgrade: mesmo fluxo — encerra o atual, cria um novo a partir de hoje. */
    @Transactional
    public Contract upgradeOrDowngrade(UUID tenantId, UUID newPlanId, int newContractedLives) {
        return createOrChangePlan(tenantId,
                new CreateContractRequest(newPlanId, newContractedLives, LocalDate.now()));
    }
}
