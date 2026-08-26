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

/** Catalogo GLOBAL de planos comerciais — sem tenant_id, sem RLS. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "plans")
public class Plan extends BaseEntity {

    @Column(name = "name", nullable = false, unique = true)
    private String name;

    @Column(name = "min_lives", nullable = false)
    private int minLives = 0;

    @Column(name = "max_lives")
    private Integer maxLives;

    @Column(name = "base_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal basePrice;

    @Enumerated(EnumType.STRING)
    @Column(name = "visibility", nullable = false, length = 10)
    private PlanVisibility visibility = PlanVisibility.available;

    @Column(name = "internal_notes")
    private String internalNotes;
}
