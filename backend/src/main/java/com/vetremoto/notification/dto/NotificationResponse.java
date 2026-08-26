package com.vetremoto.notification.dto;

import com.vetremoto.notification.domain.Notification;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

public record NotificationResponse(
        UUID id, String channel, String templateCode, Map<String, Object> payload,
        String status, OffsetDateTime sentAt, OffsetDateTime createdAt
) {
    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(n.getId(), n.getChannel().name(), n.getTemplateCode(),
                n.getPayload(), n.getStatus().name(), n.getSentAt(), n.getCreatedAt());
    }
}
