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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "usage_snapshots_monthly")
public class UsageSnapshotMonthly extends BaseEntity {

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "period", nullable = false)
    private LocalDate period;

    @Column(name = "active_lives_count", nullable = false)
    private int activeLivesCount;

    @Column(name = "contracted_lives", nullable = false)
    private int contractedLives;

    @Column(name = "amount_due", nullable = false, precision = 12, scale = 2)
    private BigDecimal amountDue;

    /** VARCHAR+CHECK: {@code open|closed}. */
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 10)
    private SnapshotStatus status = SnapshotStatus.open;

    @Column(name = "closed_at")
    private OffsetDateTime closedAt;

    public enum SnapshotStatus { open, closed }
}
