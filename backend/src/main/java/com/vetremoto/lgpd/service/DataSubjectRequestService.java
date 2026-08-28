package com.vetremoto.lgpd.service;

import com.vetremoto.audit.domain.AuditAction;
import com.vetremoto.audit.event.AuditEvent;
import com.vetremoto.audit.service.AuditService;
import com.vetremoto.lgpd.domain.DataSubjectRequest;
import com.vetremoto.lgpd.domain.DsrRequestType;
import com.vetremoto.lgpd.dto.CreateDataSubjectRequestRequest;
import com.vetremoto.lgpd.dto.UpdateDataSubjectRequestRequest;
import com.vetremoto.lgpd.event.DsrCreatedEvent;
import com.vetremoto.lgpd.repository.DataSubjectRequestRepository;
import com.vetremoto.shared.exception.ForbiddenException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.security.SecurityUtils;
import com.vetremoto.shared.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Exercicio de direitos LGPD. A resolucao de uma solicitacao {@code elimination}
 * publica um {@code AuditEvent(hard_delete)} obrigatorio, mas <b>nao executa</b>
 * exclusao fisica de dados — nao ha, em nenhum artefato do projeto, a "procedure
 * privilegiada" que o roadmap menciona como unico canal autorizado para isso.
 * A exclusao real fica para uma fase futura, quando essa procedure for definida.
 */
@Service
@RequiredArgsConstructor
public class DataSubjectRequestService {

    private final DataSubjectRequestRepository repository;
    private final AuditService auditService;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public DataSubjectRequest create(CreateDataSubjectRequestRequest request) {
        DataSubjectRequest dsr = new DataSubjectRequest();
        dsr.setTenantId(TenantContext.getRequired());
        dsr.setUserId(SecurityUtils.getCurrentUserId());
        dsr.setRequestType(request.requestType());
        dsr.setStatus(DataSubjectRequest.DsrStatus.pending);
        dsr = repository.save(dsr);

        eventPublisher.publishEvent(new DsrCreatedEvent(dsr.getTenantId(), dsr.getId(), dsr.getRequestType()));

        return dsr;
    }

    @Transactional(readOnly = true)
    public Page<DataSubjectRequest> listMine(Pageable pageable) {
        return repository.findByUserId(SecurityUtils.getCurrentUserId(), pageable);
    }

    /**
     * {@code municipal_admin}/{@code platform_admin}: fila do tenant inteiro pra
     * resolver — RLS ({@code tenant_isolation_dsr}, V7) já restringe ao tenant do
     * ator, mesmo padrão de {@code AppointmentService#listForTenantStaff}.
     */
    @Transactional(readOnly = true)
    public Page<DataSubjectRequest> listForTenantStaff(Pageable pageable) {
        return repository.findAll(pageable);
    }

    @Transactional(readOnly = true)
    public DataSubjectRequest getById(UUID id) {
        DataSubjectRequest dsr = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("DataSubjectRequest", id));
        if (SecurityUtils.hasRole("citizen") && !dsr.getUserId().equals(SecurityUtils.getCurrentUserId())) {
            throw new ForbiddenException("Solicitacao nao pertence ao usuario autenticado.");
        }
        return dsr;
    }

    /** {@code municipal_admin}/{@code platform_admin} apenas — nunca o proprio titular. */
    @Transactional
    public DataSubjectRequest resolve(UUID id, UpdateDataSubjectRequestRequest request) {
        DataSubjectRequest dsr = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("DataSubjectRequest", id));

        DataSubjectRequest.DsrStatus previousStatus = dsr.getStatus();
        dsr.setStatus(request.status());
        dsr.setResolvedAt(OffsetDateTime.now());
        dsr.setResolvedBy(SecurityUtils.getCurrentUserId());
        dsr = repository.save(dsr);

        auditService.record(new AuditEvent(
                SecurityUtils.getCurrentUserId(), dsr.getTenantId(), AuditAction.write,
                "data_subject_request", dsr.getId(),
                java.util.Map.of("status", previousStatus.name()),
                java.util.Map.of("status", dsr.getStatus().name()),
                request.resolutionNotes(), null));

        if (dsr.getRequestType() == DsrRequestType.elimination
                && dsr.getStatus() == DataSubjectRequest.DsrStatus.completed) {
            auditService.record(new AuditEvent(
                    SecurityUtils.getCurrentUserId(), dsr.getTenantId(), AuditAction.hard_delete,
                    "data_subject_request", dsr.getId(), null, null,
                    "Exclusao aprovada via DSR " + dsr.getId() + " — execucao fisica pendente de procedure "
                            + "privilegiada (nao definida ainda no projeto).", null));
        }

        return dsr;
    }
}
