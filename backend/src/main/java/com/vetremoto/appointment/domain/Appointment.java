package com.vetremoto.appointment.domain;

import com.vetremoto.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "appointments")
public class Appointment extends BaseEntity {

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "pet_id", nullable = false)
    private UUID petId;

    /** NULL enquanto nao atribuido (na fila). */
    @Column(name = "vet_id")
    private UUID vetId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "appointment_type", nullable = false, columnDefinition = "appointment_type")
    private AppointmentType appointmentType;

    /** VARCHAR+CHECK — ver {@link AppointmentStatusTransition} para a maquina de estados. */
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private AppointmentStatus status = AppointmentStatus.queued;

    /** Obrigatorio apenas quando {@code appointmentType = scheduled}. */
    @Column(name = "scheduled_at")
    private OffsetDateTime scheduledAt;

    /** Instante em que o vet chamou o cidadao (status = {@code awaiting_citizen}); base do timeout de 60s. */
    @Column(name = "called_at")
    private OffsetDateTime calledAt;

    @Column(name = "reason_text", nullable = false)
    private String reasonText;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "triage_classification", nullable = false, columnDefinition = "triage_classification")
    private TriageClassification triageClassification;
}
