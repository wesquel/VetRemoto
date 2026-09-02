package com.vetremoto.teleconsultation.dto;

import com.vetremoto.shared.integration.VideoSessionService;

import java.util.Map;

/**
 * Credenciais que o cliente {@code amazon-chime-sdk-js} consome:
 * {@code meeting} = resposta do CreateMeeting, {@code attendee} = resposta do
 * CreateAttendee (ambas no shape PascalCase da API do Chime).
 *
 * <p>O endpoint devolve {@code 200} com corpo {@code null} quando o perfil ativo
 * nao tem video real (ambiente local) — o frontend trata isso como "sem video".</p>
 */
public record VideoCredentialsResponse(Map<String, Object> meeting, Map<String, Object> attendee) {

    public static VideoCredentialsResponse from(VideoSessionService.JoinCredentials c) {
        return c == null ? null : new VideoCredentialsResponse(c.meeting(), c.attendee());
    }
}
