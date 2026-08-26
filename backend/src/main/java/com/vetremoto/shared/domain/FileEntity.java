package com.vetremoto.shared.domain;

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

import java.util.UUID;

/**
 * Metadados de um arquivo armazenado (foto de pet, PDF de prescricao, relatorio de
 * consumo, etc.). Mapeia a tabela {@code files}.
 *
 * <p>Nome da classe e {@code FileEntity} (nao {@code File}) para nao colidir com
 * {@link java.io.File}. Imutavel apos criacao — uma nova versao e um novo registro,
 * nunca um UPDATE (sem {@code updated_at} na tabela).</p>
 *
 * <p>{@code ownerId}/{@code ownerType} formam uma referencia polimorfica sem FK no
 * banco — resolvida manualmente pelo Service que sabe o contexto (pet, prontuario,
 * prescricao, etc.), nunca como {@code @ManyToOne}.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "files")
public class FileEntity extends CreatedAtEntity {

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "owner_type", nullable = false, columnDefinition = "file_owner_type")
    private FileOwnerType ownerType;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(name = "s3_key", nullable = false)
    private String s3Key;

    @Column(name = "mime_type", nullable = false)
    private String mimeType;

    @Column(name = "checksum", nullable = false)
    private String checksum;

    @Column(name = "uploaded_by")
    private UUID uploadedBy;
}
