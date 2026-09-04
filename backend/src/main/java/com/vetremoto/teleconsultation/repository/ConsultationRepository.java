package com.vetremoto.teleconsultation.repository;

import com.vetremoto.teleconsultation.domain.Consultation;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ConsultationRepository extends JpaRepository<Consultation, UUID> {

    Optional<Consultation> findByAppointmentId(UUID appointmentId);

    /**
     * Ultimas consultas ja encerradas (mais recentes primeiro) — a media de
     * {@code endedAt - startedAt} alimenta a previsao de espera (ETA) da fila.
     * RLS restringe ao tenant do ator.
     */
    @Query("""
        SELECT c FROM Consultation c
        WHERE c.startedAt IS NOT NULL AND c.endedAt IS NOT NULL
        ORDER BY c.endedAt DESC
        """)
    List<Consultation> findRecentCompleted(Pageable pageable);

    /**
     * Consultas com sala de video ainda apontada que ja podem ser liberadas:
     * encerradas (o {@code DeleteMeeting} do fluxo normal pode ter falhado) ou
     * em andamento ha tempo demais (o vet nunca clicou "Encerrar"). Usado pelo
     * {@code StaleVideoMeetingSweeper}.
     */
    @Query("""
        SELECT c FROM Consultation c
        WHERE c.videoMeetingId IS NOT NULL
          AND (c.endedAt IS NOT NULL OR c.startedAt < :staleBefore)
        """)
    List<Consultation> findReleasableVideoMeetings(@Param("staleBefore") OffsetDateTime staleBefore);
}
