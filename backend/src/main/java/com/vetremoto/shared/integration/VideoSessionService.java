package com.vetremoto.shared.integration;

import java.util.UUID;

/**
 * Porta de sessao de video da teleconsulta. MVP local: {@link LocalVideoSessionService}
 * gera apenas um token/URL simulado. Fase 6: trocar por AWS Chime SDK real — nenhum
 * Service de dominio muda, pois {@code ConsultationService} depende so desta interface.
 */
public interface VideoSessionService {

    record SessionInfo(String joinUrl, String sessionToken) {}

    SessionInfo createSession(UUID consultationId);

    void endSession(UUID consultationId);
}
