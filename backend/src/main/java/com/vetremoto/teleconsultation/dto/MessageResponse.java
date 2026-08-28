package com.vetremoto.teleconsultation.dto;

import com.vetremoto.teleconsultation.domain.ConsultationMessage;

import java.time.OffsetDateTime;
import java.util.UUID;

public record MessageResponse(
        UUID id,
        UUID senderUserId,
        String body,
        OffsetDateTime createdAt
) {

    public static MessageResponse from(ConsultationMessage message) {
        return new MessageResponse(message.getId(), message.getSenderUserId(), message.getBody(), message.getCreatedAt());
    }
}
