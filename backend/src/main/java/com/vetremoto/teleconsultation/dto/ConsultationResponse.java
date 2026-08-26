package com.vetremoto.teleconsultation.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.vetremoto.shared.integration.VideoSessionService;
import com.vetremoto.teleconsultation.domain.Consultation;

import java.time.OffsetDateTime;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ConsultationResponse(
        UUID id,
        UUID appointmentId,
        OffsetDateTime startedAt,
        OffsetDateTime endedAt,
        String channel,
        String joinUrl,
        String sessionToken
) {

    public static ConsultationResponse from(Consultation c, VideoSessionService.SessionInfo session) {
        return new ConsultationResponse(
                c.getId(), c.getAppointmentId(), c.getStartedAt(), c.getEndedAt(),
                c.getChannel().name(),
                session != null ? session.joinUrl() : null,
                session != null ? session.sessionToken() : null);
    }
}
