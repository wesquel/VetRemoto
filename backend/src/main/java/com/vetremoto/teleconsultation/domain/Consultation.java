package com.vetremoto.teleconsultation.domain;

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
@Table(name = "consultations")
public class Consultation extends BaseEntity {

    /** Denormalizado de {@code appointments.tenant_id} — permite RLS/indice sem JOIN. */
    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "appointment_id", nullable = false, unique = true)
    private UUID appointmentId;

    @Column(name = "started_at")
    private OffsetDateTime startedAt;

    @Column(name = "ended_at")
    private OffsetDateTime endedAt;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "channel", nullable = false, columnDefinition = "consultation_channel")
    private ConsultationChannel channel = ConsultationChannel.video;

    @Column(name = "connection_fallback_used", nullable = false)
    private boolean connectionFallbackUsed = false;

    /**
     * ID da sala no provedor de video (Chime SDK Meetings em prod). NULL ate o
     * {@code start} da consulta, ou sempre NULL se {@link #channel} != video.
     * Ver {@code V20} e {@link com.vetremoto.shared.integration.VideoSessionService}.
     */
    @Column(name = "video_meeting_id")
    private String videoMeetingId;

    /** FK para {@code consents} — modulo LGPD (4E). Nao usado nesta fase. */
    @Column(name = "consent_id")
    private UUID consentId;
}
