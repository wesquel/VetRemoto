package com.vetremoto.notification.service;

import com.vetremoto.appointment.event.AppointmentCallExpiredEvent;
import com.vetremoto.appointment.event.AppointmentCalledEvent;
import com.vetremoto.appointment.event.AppointmentClaimedEvent;
import com.vetremoto.billing.event.BillingLimitAlertEvent;
import com.vetremoto.identity.repository.UserRoleRepository;
import com.vetremoto.lgpd.event.DsrCreatedEvent;
import com.vetremoto.notification.domain.NotificationChannel;
import com.vetremoto.pets.domain.Pet;
import com.vetremoto.pets.domain.Tutor;
import com.vetremoto.pets.repository.PetRepository;
import com.vetremoto.pets.repository.TutorRepository;
import com.vetremoto.teleconsultation.event.ConsultationEndedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Substitui o consumer SQS real do roadmap: reage a eventos de outros dominios
 * apos o COMMIT da transacao de origem e cria a {@code Notification} correspondente.
 * O envio pelo canal real (SMS/e-mail/WhatsApp) e um stub — apenas marca como
 * {@code sent} (ver {@link NotificationService#dispatch}).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationDispatcher {

    private final NotificationService notificationService;
    private final UserRoleRepository userRoleRepository;
    private final PetRepository petRepository;
    private final TutorRepository tutorRepository;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onBillingLimitAlert(BillingLimitAlertEvent event) {
        resolveManagerUserIds(event.tenantId()).forEach(managerId -> notificationService.dispatch(
                event.tenantId(), managerId, NotificationChannel.app, "billing_limit_alert",
                Map.of(
                        "activeLives", event.activeLives(),
                        "contractedLives", event.contractedLives(),
                        "percentReached", event.percentReached()
                )));
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onAppointmentClaimed(AppointmentClaimedEvent event) {
        resolveTutorUserId(event.petId()).ifPresent(tutorUserId -> notificationService.dispatch(
                event.tenantId(), tutorUserId, NotificationChannel.app, "appointment_claimed",
                Map.of("appointmentId", event.appointmentId())));
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onAppointmentCalled(AppointmentCalledEvent event) {
        resolveTutorUserId(event.petId()).ifPresent(tutorUserId -> notificationService.dispatch(
                event.tenantId(), tutorUserId, NotificationChannel.app, "appointment_called",
                Map.of("appointmentId", event.appointmentId())));
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onAppointmentCallExpired(AppointmentCallExpiredEvent event) {
        resolveTutorUserId(event.petId()).ifPresent(tutorUserId -> notificationService.dispatch(
                event.tenantId(), tutorUserId, NotificationChannel.app, "appointment_call_expired",
                Map.of("appointmentId", event.appointmentId())));
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onConsultationEnded(ConsultationEndedEvent event) {
        resolveTutorUserId(event.petId()).ifPresent(tutorUserId -> notificationService.dispatch(
                event.tenantId(), tutorUserId, NotificationChannel.app, "consultation_ended",
                Map.of("appointmentId", event.appointmentId())));
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onDsrCreated(DsrCreatedEvent event) {
        resolveAdminUserIds(event.tenantId()).forEach(adminId -> notificationService.dispatch(
                event.tenantId(), adminId, NotificationChannel.app, "dsr_created",
                Map.of("dsrId", event.dsrId(), "requestType", event.requestType().name())));
    }

    private java.util.Optional<UUID> resolveTutorUserId(UUID petId) {
        return petRepository.findById(petId)
                .map(Pet::getTutorId)
                .flatMap(tutorRepository::findById)
                .map(Tutor::getUserId);
    }

    private List<UUID> resolveManagerUserIds(UUID tenantId) {
        return userRoleRepository.findUserIdsByRoleCodeAndTenantId("municipal_manager", tenantId);
    }

    private List<UUID> resolveAdminUserIds(UUID tenantId) {
        return userRoleRepository.findUserIdsByRoleCodeAndTenantId("municipal_admin", tenantId);
    }
}
