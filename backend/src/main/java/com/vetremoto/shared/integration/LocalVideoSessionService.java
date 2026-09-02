package com.vetremoto.shared.integration;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * Stub para ambientes sem Chime (dev, test, docker e default). Nao ha video
 * real: {@link #joinCredentials} devolve {@code null} e as telas do frontend
 * mostram um aviso no lugar do componente de video.
 */
@Slf4j
@Service
@Profile("!prod")
public class LocalVideoSessionService implements VideoSessionService {

    @Override
    public String createSession(UUID consultationId) {
        log.debug("[video-stub] createSession consultationId={}", consultationId);
        return "local-" + consultationId;
    }

    @Override
    public JoinCredentials joinCredentials(UUID consultationId, String providerMeetingId, UUID userId) {
        log.debug("[video-stub] joinCredentials consultationId={} user={} — sem video real neste perfil",
                consultationId, userId);
        return null;
    }

    @Override
    public void endSession(UUID consultationId, String providerMeetingId) {
        log.debug("[video-stub] endSession consultationId={}", consultationId);
    }
}
