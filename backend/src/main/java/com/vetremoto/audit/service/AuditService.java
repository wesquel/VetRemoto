package com.vetremoto.audit.service;

import com.vetremoto.audit.domain.AuditLog;
import com.vetremoto.audit.event.AuditEvent;
import com.vetremoto.audit.repository.AuditLogRepository;
import com.vetremoto.shared.util.IdGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.OffsetDateTime;

/**
 * Publica e persiste eventos de auditoria.
 *
 * <p><b>Regra critica do roadmap:</b> o evento e publicado dentro da transacao de
 * negocio via {@link #record(AuditEvent)}, mas so e persistido em {@code audit_logs}
 * {@link TransactionalEventListener depois do COMMIT} — nunca antes, e nunca na mesma
 * transacao da requisicao original (evita gravar auditoria de uma operacao que acabou
 * sendo revertida por rollback).</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final ApplicationEventPublisher eventPublisher;

    /** Chamado pelos Services de dominio dentro de um metodo {@code @Transactional}. */
    public void record(AuditEvent event) {
        eventPublisher.publishEvent(event);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onAuditEvent(AuditEvent event) {
        AuditLog entry = new AuditLog();
        entry.setId(IdGenerator.newId());
        entry.setCreatedAt(OffsetDateTime.now());
        entry.setTenantId(event.tenantId());
        entry.setActorId(event.actorId());
        entry.setAction(event.action());
        entry.setResourceType(event.resourceType());
        entry.setResourceId(event.resourceId());
        entry.setBefore(event.before());
        entry.setAfter(event.after());
        entry.setJustification(event.justification());
        entry.setIpAddress(event.ipAddress());

        auditLogRepository.save(entry);
        log.debug("Audit log persistido: action={}, resourceType={}, resourceId={}",
                event.action(), event.resourceType(), event.resourceId());
    }
}
