package com.vetremoto.billing.service;

import com.vetremoto.billing.domain.UsageEvent;
import com.vetremoto.billing.domain.UsageEventType;
import com.vetremoto.billing.repository.UsageEventRepository;
import com.vetremoto.pets.event.PetActivatedEvent;
import com.vetremoto.pets.event.PetDeactivatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.LocalDate;

/**
 * Substitui o consumer SQS real do roadmap: consome os eventos de ciclo de vida do
 * pet (modulo Pets, 4A) apos o COMMIT da transacao de origem e grava em
 * {@code usage_events} — a fonte de verdade do billing.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UsageEventListener {

    private final UsageEventRepository usageEventRepository;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onPetActivated(PetActivatedEvent event) {
        record(event.tenantId(), event.petId(), UsageEventType.activated);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onPetDeactivated(PetDeactivatedEvent event) {
        record(event.tenantId(), event.petId(), UsageEventType.deactivated);
    }

    private void record(java.util.UUID tenantId, java.util.UUID petId, UsageEventType type) {
        UsageEvent usageEvent = new UsageEvent();
        usageEvent.setTenantId(tenantId);
        usageEvent.setPetId(petId);
        usageEvent.setEventType(type);
        usageEvent.setEventDate(LocalDate.now());
        usageEvent.setSource("pets-module");
        usageEventRepository.save(usageEvent);
        log.debug("UsageEvent registrado: tenant={}, pet={}, type={}", tenantId, petId, type);
    }
}
