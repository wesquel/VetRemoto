package com.vetremoto.pets.domain;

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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "pets")
public class Pet extends BaseEntity {

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "tutor_id", nullable = false)
    private UUID tutorId;

    @Column(name = "name", nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "species", nullable = false, columnDefinition = "pet_species")
    private PetSpecies species;

    @Column(name = "breed")
    private String breed;

    /** Sem CHECK no banco — validado apenas na camada de aplicacao (male/female/unknown). */
    @Column(name = "sex")
    private String sex;

    @Column(name = "birth_date_approx")
    private LocalDate birthDateApprox;

    @Column(name = "weight_kg", precision = 5, scale = 2)
    private BigDecimal weightKg;

    /** Sem CHECK no banco — validado apenas na camada de aplicacao (pequeno/medio/grande). */
    @Column(name = "size")
    private String size;

    /** Unico globalmente quando presente (indice parcial na migration) — nao redeclarado aqui. */
    @Column(name = "microchip")
    private String microchip;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "status", nullable = false, columnDefinition = "pet_status")
    private PetStatus status = PetStatus.active;

    @Column(name = "photo_s3_key")
    private String photoS3Key;

    /** {@code hash(tutor_id + nome + especie + data_nasc_aproximada)} — deteccao de duplicidade. */
    @Column(name = "deduplication_key", nullable = false)
    private String deduplicationKey;
}
