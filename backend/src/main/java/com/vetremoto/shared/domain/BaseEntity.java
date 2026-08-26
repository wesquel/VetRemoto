package com.vetremoto.shared.domain;

import jakarta.persistence.*;
import lombok.Getter;
import org.hibernate.annotations.GenericGenerator;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Entidade base para todos os agregados do VetRemoto.
 *
 * <p><b>PK:</b> UUID gerado como <b>UUIDv7</b> pela camada de aplicacao (Java),
 * nao via {@code gen_random_uuid()} do banco. UUIDv7 e temporalmente ordenado
 * (primeiros 48 bits = timestamp em ms), o que torna a escrita sequencial no
 * indice B-Tree da PK — mesmo beneficio de um BIGSERIAL, mantendo as vantagens
 * do UUID (nao enumeravel, seguro para merge entre ambientes).
 * Ref: modelo-de-dados secao 0.1a.</p>
 *
 * <p><b>Timestamps:</b> {@code createdAt} e {@code updatedAt} em
 * {@link OffsetDateTime} (com fuso horario) para evitar ambiguidade em
 * ambiente multi-tenant com municipios potencialmente em fusos diferentes.</p>
 */
@Getter
@MappedSuperclass
public abstract class BaseEntity {

    /**
     * Chave primaria UUID v7.
     * O valor e gerado pelo {@link com.vetremoto.shared.util.IdGenerator}
     * antes do INSERT — o banco nao tem DEFAULT para esta coluna em producao.
     */
    @Id
    @GeneratedValue(generator = "uuidv7")
    @GenericGenerator(name = "uuidv7", type = com.vetremoto.shared.util.IdGenerator.class)
    @Column(name = "id", updatable = false, nullable = false, columnDefinition = "uuid")
    private UUID id;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    protected void prePersist() {
        OffsetDateTime now = OffsetDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void preUpdate() {
        this.updatedAt = OffsetDateTime.now();
    }
}
