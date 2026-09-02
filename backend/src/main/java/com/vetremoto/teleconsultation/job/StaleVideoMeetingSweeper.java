package com.vetremoto.teleconsultation.job;

import com.vetremoto.shared.integration.VideoSessionService;
import com.vetremoto.shared.tenant.TenantContext;
import com.vetremoto.teleconsultation.domain.Consultation;
import com.vetremoto.teleconsultation.repository.ConsultationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;

/**
 * Varre salas de video (Chime SDK) que ficaram para tras e as encerra.
 *
 * <p>{@code ConsultationService.end()} ja chama {@code DeleteMeeting} no fluxo
 * normal; este job cobre dois buracos: o {@code DeleteMeeting} do {@code end()}
 * ter falhado, e o veterinario nunca clicar "Encerrar" (consulta fica
 * {@code in_progress} pra sempre). Sala Chime sem attendee conectado nao gera
 * custo, mas uma com participante pendurado gera ate o teto de 24h — aqui ela
 * cai em no maximo um intervalo de varredura.</p>
 *
 * <p>Bean separado de proposito: {@code @Scheduled} nao funciona em
 * auto-invocacao, e o escopo global ({@link TenantContext#runAsGlobalSystem})
 * precisa envolver as chamadas de repositorio — mesmo padrao de
 * {@code AuditExportWorker} / {@code UsageService}. Cada {@code repository.*}
 * roda na sua propria transacao implicita, com
 * {@code SET LOCAL app.is_global_scope = 'true'} aplicado pelo
 * {@code TenantTransactionInterceptor} (a politica RLS de {@code consultations}
 * virou dupla na {@code V21} justamente pra permitir isto).</p>
 */
@Slf4j
@Component
public class StaleVideoMeetingSweeper {

    private final ConsultationRepository consultationRepository;
    private final VideoSessionService videoSessionService;
    private final Duration staleAfter;

    public StaleVideoMeetingSweeper(
            ConsultationRepository consultationRepository,
            VideoSessionService videoSessionService,
            @Value("${vetremoto.video.stale-after-hours:3}") long staleAfterHours) {
        this.consultationRepository = consultationRepository;
        this.videoSessionService = videoSessionService;
        this.staleAfter = Duration.ofHours(staleAfterHours);
    }

    @Scheduled(
            fixedDelayString = "${vetremoto.video.sweep-interval-ms:1200000}",
            initialDelayString = "${vetremoto.video.sweep-initial-delay-ms:120000}")
    public void sweep() {
        TenantContext.runAsGlobalSystem(this::doSweep);
    }

    private void doSweep() {
        OffsetDateTime staleBefore = OffsetDateTime.now().minus(staleAfter);
        List<Consultation> releasable = consultationRepository.findReleasableVideoMeetings(staleBefore);
        if (releasable.isEmpty()) {
            return;
        }
        log.info("[video-sweep] {} sala(s) de video para encerrar", releasable.size());
        for (Consultation c : releasable) {
            try {
                videoSessionService.endSession(c.getId(), c.getVideoMeetingId());
                c.setVideoMeetingId(null);
                consultationRepository.save(c);
            } catch (Exception e) {
                log.warn("[video-sweep] falha ao encerrar consultationId={}: {}", c.getId(), e.toString());
            }
        }
    }
}
