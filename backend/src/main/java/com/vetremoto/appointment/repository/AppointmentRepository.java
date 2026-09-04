package com.vetremoto.appointment.repository;

import com.vetremoto.appointment.domain.Appointment;
import com.vetremoto.appointment.domain.AppointmentStatus;
import com.vetremoto.appointment.domain.AppointmentType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AppointmentRepository extends JpaRepository<Appointment, UUID> {

    Page<Appointment> findByPetIdIn(List<UUID> petIds, Pageable pageable);

    /** Fila de demanda: {@code appointment_type='on_demand' AND status='queued'}, FIFO. */
    Page<Appointment> findByAppointmentTypeAndStatusOrderByCreatedAtAsc(
            AppointmentType type, AppointmentStatus status, Pageable pageable);

    boolean existsByPetIdAndStatusIn(UUID petId, List<AppointmentStatus> statuses);

    /** Um cidadao so pode ter um atendimento ativo por vez, somando todos os pets dele. */
    boolean existsByPetIdInAndStatusIn(List<UUID> petIds, List<AppointmentStatus> statuses);

    boolean existsByPetIdAndVetId(UUID petId, UUID vetId);

    /** Pet na fila sem vet atribuido — permite ao vet visualizar dados do pet antes de assumir. */
    boolean existsByPetIdAndVetIdIsNullAndStatusIn(UUID petId, List<AppointmentStatus> statuses);

    /** Um veterinario nao pode chamar o proximo enquanto ainda tem um atendimento em aberto. */
    boolean existsByVetIdAndStatusIn(UUID vetId, List<AppointmentStatus> statuses);

    /** Usado pelo gauge de metricas {@code vetremoto.appointments.queue.size} (roadmap 5.2). */
    long countByAppointmentTypeAndStatus(AppointmentType type, AppointmentStatus status);

    /** Pessoas a frente na fila de demanda: mesmos filtros da FIFO, com {@code created_at} anterior ao do cidadao. */
    long countByAppointmentTypeAndStatusAndCreatedAtLessThan(
            AppointmentType type, AppointmentStatus status, OffsetDateTime ref);

    /** Chamadas em aberto ({@code awaiting_citizen}) cujo prazo ja passou — usado pelo {@code QueueCallTimeoutSweeper}. */
    List<Appointment> findByStatusAndCalledAtLessThan(AppointmentStatus status, OffsetDateTime cutoff);

    /**
     * Cabeca da fila de demanda ({@code on_demand}, {@code queued}, sem vet), travada com
     * {@code FOR UPDATE SKIP LOCKED} — dois veterinarios clicando "Chamar proximo" ao mesmo
     * tempo pegam linhas diferentes; se so havia uma, o segundo recebe {@code Optional.empty()}.
     */
    @Query(value = """
            SELECT * FROM appointments
            WHERE tenant_id = :tenantId
              AND appointment_type = 'on_demand'
              AND status = 'queued'
              AND vet_id IS NULL
            ORDER BY created_at ASC
            LIMIT 1
            FOR UPDATE SKIP LOCKED
            """, nativeQuery = true)
    Optional<Appointment> lockNextInQueue(@Param("tenantId") UUID tenantId);

    /** Visao do veterinario: propria agenda (atribuidos a ele) + fila geral ainda nao atribuida. */
    @Query("""
            SELECT a FROM Appointment a
            WHERE a.vetId = :vetId OR (a.status = :queued AND a.vetId IS NULL)
            """)
    Page<Appointment> findOwnAndQueueForVet(
            @Param("vetId") UUID vetId, @Param("queued") AppointmentStatus queued, Pageable pageable);

    /** Base de "Meus Pacientes": todo atendimento que este vet ja assumiu, mais recente primeiro. */
    List<Appointment> findByVetIdOrderByCreatedAtDesc(UUID vetId);
}
