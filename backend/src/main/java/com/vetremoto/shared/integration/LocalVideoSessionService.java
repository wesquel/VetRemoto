package com.vetremoto.shared.integration;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Slf4j
@Service
public class LocalVideoSessionService implements VideoSessionService {

    @Override
    public SessionInfo createSession(UUID consultationId) {
        log.debug("Sessao de video simulada (stub Chime SDK) criada para consultationId={}", consultationId);
        String token = "dev-session-" + UUID.randomUUID();
        return new SessionInfo("local-dev://video/" + consultationId, token);
    }

    @Override
    public void endSession(UUID consultationId) {
        log.debug("Sessao de video simulada (stub Chime SDK) encerrada para consultationId={}", consultationId);
    }
}
