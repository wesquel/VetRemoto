package com.vetremoto.notification.service;

import com.vetremoto.billing.event.BillingLimitAlertEvent;
import com.vetremoto.identity.repository.UserRoleRepository;
import com.vetremoto.notification.domain.NotificationChannel;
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
 * (aqui, alerta de limite de billing) apos o COMMIT da transacao de origem e cria
 * a {@code Notification} correspondente. O envio pelo canal real (SMS/e-mail/
 * WhatsApp) e um stub — apenas marca como {@code sent} (ver {@link NotificationService#dispatch}).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationDispatcher {

    private final NotificationService notificationService;
    private final UserRoleRepository userRoleRepository;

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

    private List<UUID> resolveManagerUserIds(UUID tenantId) {
        return userRoleRepository.findUserIdsByRoleCodeAndTenantId("municipal_manager", tenantId);
    }
}
