package com.vetremoto.teleconsultation.domain;

import com.vetremoto.shared.domain.CreatedAtEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

/** Mensagem de chat trocada durante a teleconsulta — imutavel apos enviada (sem updated_at). */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "consultation_messages")
public class ConsultationMessage extends CreatedAtEntity {

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "consultation_id", nullable = false)
    private UUID consultationId;

    @Column(name = "sender_user_id", nullable = false)
    private UUID senderUserId;

    @Column(name = "body", nullable = false)
    private String body;
}
