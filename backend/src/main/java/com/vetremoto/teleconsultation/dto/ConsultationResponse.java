package com.vetremoto.teleconsultation.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.vetremoto.teleconsultation.domain.Consultation;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * As credenciais de video NAO vem aqui — sao pesadas e por-participante; o
 * cliente pega em {@code GET /consultations/{appointmentId}/video-credentials}.
 * {@code videoReady} diz se ja existe sala (canal video + start feito), pro
 * frontend decidir mostrar o botao de entrar no video.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ConsultationResponse(
        UUID id,
        UUID appointmentId,
        OffsetDateTime startedAt,
        OffsetDateTime endedAt,
        String channel,
        boolean videoReady
) {

    public static ConsultationResponse from(Consultation c) {
        return new ConsultationResponse(
                c.getId(), c.getAppointmentId(), c.getStartedAt(), c.getEndedAt(),
                c.getChannel().name(),
                c.getVideoMeetingId() != null);
    }
}
