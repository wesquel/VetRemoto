package com.vetremoto.medicalrecord.domain;

import com.vetremoto.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

/**
 * Prontuario clinico — um por {@code consultation_id} (UNIQUE no banco).
 *
 * <p><b>Dado sensivel:</b> os campos de texto livre sao tratados como sensiveis por
 * precaucao — todo GET individual deve gerar {@code audit_logs.action='read_sensitive'}
 * (ver {@code MedicalRecordService.getById}).</p>
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "medical_records")
public class MedicalRecord extends BaseEntity {

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "pet_id", nullable = false)
    private UUID petId;

    @Column(name = "consultation_id", nullable = false, unique = true)
    private UUID consultationId;

    @Column(name = "vet_id", nullable = false)
    private UUID vetId;

    @Column(name = "queixa", columnDefinition = "text")
    private String queixa;

    @Column(name = "anamnese", columnDefinition = "text")
    private String anamnese;

    @Column(name = "avaliacao", columnDefinition = "text")
    private String avaliacao;

    @Column(name = "diagnostico", columnDefinition = "text")
    private String diagnostico;

    @Column(name = "conduta", columnDefinition = "text")
    private String conduta;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;
}
