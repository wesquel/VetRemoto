package com.vetremoto.notification.service;

import com.vetremoto.notification.domain.Notification;
import com.vetremoto.notification.domain.NotificationChannel;
import com.vetremoto.notification.repository.NotificationRepository;
import com.vetremoto.shared.exception.ForbiddenException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;

    @Transactional(readOnly = true)
    public Page<Notification> listMine(Pageable pageable) {
        return notificationRepository.findByUserId(SecurityUtils.getCurrentUserId(), pageable);
    }

    @Transactional
    public Notification markRead(UUID id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", id));
        if (!notification.getUserId().equals(SecurityUtils.getCurrentUserId())) {
            throw new ForbiddenException("Notificacao nao pertence ao usuario autenticado.");
        }
        notification.setStatus(Notification.NotificationStatus.read);
        return notificationRepository.save(notification);
    }

    /** Cria e ja marca como "enviada" — canal real (SMS/e-mail/WhatsApp) e stub nesta fase. */
    @Transactional
    public Notification dispatch(UUID tenantId, UUID userId, NotificationChannel channel,
                                  String templateCode, Map<String, Object> payload) {
        Notification notification = new Notification();
        notification.setTenantId(tenantId);
        notification.setUserId(userId);
        notification.setChannel(channel);
        notification.setTemplateCode(templateCode);
        notification.setPayload(payload != null ? payload : Map.of());
        notification.setStatus(Notification.NotificationStatus.sent);
        notification.setSentAt(OffsetDateTime.now());
        return notificationRepository.save(notification);
    }
}
