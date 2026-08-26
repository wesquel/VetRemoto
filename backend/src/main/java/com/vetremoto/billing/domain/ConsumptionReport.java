package com.vetremoto.billing.domain;

import com.vetremoto.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.UUID;

/** Uma linha por municipio, por execucao em lote de "Gerar Relatorio de Consumo". */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "consumption_reports")
public class ConsumptionReport extends BaseEntity {

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    /** Agrupa todas as linhas de uma mesma chamada em lote — sem FK, chave logica. */
    @Column(name = "batch_id", nullable = false)
    private UUID batchId;

    @Column(name = "period", nullable = false)
    private LocalDate period;

    @Column(name = "generated_by", nullable = false)
    private UUID generatedBy;

    @Column(name = "sent_to_email", nullable = false)
    private String sentToEmail;

    /** VARCHAR+CHECK: {@code pending|sent|failed}. */
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 10)
    private ReportStatus status = ReportStatus.pending;

    @Column(name = "file_id")
    private UUID fileId;

    public enum ReportStatus { pending, sent, failed }
}
