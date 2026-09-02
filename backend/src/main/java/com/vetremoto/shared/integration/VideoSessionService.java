package com.vetremoto.shared.integration;

import java.util.Map;
import java.util.UUID;

/**
 * Porta de sessao de video da teleconsulta.
 *
 * <ul>
 *   <li>{@link LocalVideoSessionService} — perfis nao-prod: nao ha video real,
 *       {@link #joinCredentials} devolve {@code null}.</li>
 *   <li>{@link ChimeVideoSessionService} — perfil {@code prod}: Amazon Chime SDK Meetings.</li>
 * </ul>
 *
 * Nenhum Service de dominio depende da implementacao concreta — so desta interface.
 */
public interface VideoSessionService {

    /**
     * Cria (de forma idempotente) a sala de video da consulta e devolve o ID
     * dela no provedor, para persistir em {@code consultations.video_meeting_id}.
     */
    String createSession(UUID consultationId);

    /**
     * Credenciais de entrada de UM participante na sala.
     *
     * @param providerMeetingId o ID devolvido por {@link #createSession} (persistido
     *                          na consultation); pode ser {@code null}, caso em que a
     *                          implementacao decide (recriar / falhar).
     * @return payload que o cliente {@code amazon-chime-sdk-js} consome
     *         ({@code meeting} = resposta do CreateMeeting, {@code attendee} = resposta
     *         do CreateAttendee, ambas no shape PascalCase da API do Chime), ou
     *         {@code null} quando nao ha video real (ambiente local).
     */
    JoinCredentials joinCredentials(UUID consultationId, String providerMeetingId, UUID userId);

    /** Encerra a sala no provedor. No-op se ela ja nao existir. */
    void endSession(UUID consultationId, String providerMeetingId);

    record JoinCredentials(Map<String, Object> meeting, Map<String, Object> attendee) {}
}
