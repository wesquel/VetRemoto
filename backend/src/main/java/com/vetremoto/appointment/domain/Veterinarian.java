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

import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "veterinarians")
public class Veterinarian extends BaseEntity {

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "crmv", nullable = false)
    private String crmv;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "specialties", columnDefinition = "text[]")
    private List<String> specialties;

    /** VARCHAR+CHECK — mudado a cada login/logout do vet, sem tipo nativo. */
    @Enumerated(EnumType.STRING)
    @Column(name = "availability_status", nullable = false, length = 10)
    private AvailabilityStatus availabilityStatus = AvailabilityStatus.away;
}
