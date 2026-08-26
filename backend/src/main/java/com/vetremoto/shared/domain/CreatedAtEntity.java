package com.vetremoto.shared.domain;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import lombok.Getter;
import org.hibernate.annotations.GenericGenerator;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Base para entidades "somente criacao": tem {@code id} (UUIDv7) e {@code created_at},
 * mas nunca {@code updated_at} — o registro, uma vez gravado, nunca e editado
 * (ex.: {@code user_roles}, {@code files}, {@code usage_events}). Editar exigiria
 * revogar/recriar, nao um UPDATE.
 */
@Getter
@MappedSuperclass
public abstract class CreatedAtEntity {

    @Id
    @GeneratedValue(generator = "uuidv7")
    @GenericGenerator(name = "uuidv7", type = com.vetremoto.shared.util.IdGenerator.class)
    @Column(name = "id", updatable = false, nullable = false, columnDefinition = "uuid")
    private UUID id;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    protected void prePersist() {
        this.createdAt = OffsetDateTime.now();
    }
}
