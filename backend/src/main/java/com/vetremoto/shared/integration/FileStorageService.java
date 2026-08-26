package com.vetremoto.shared.integration;

import java.util.UUID;

/**
 * Porta de armazenamento de arquivos. MVP local: {@link LocalFileStorageService}
 * grava em disco. Fase 6: trocar por uma implementacao S3 — nenhum Service de
 * dominio muda, pois todos dependem apenas desta interface.
 */
public interface FileStorageService {

    /**
     * Armazena o conteudo e retorna a chave logica ({@code s3_key}) para persistir
     * em {@code files.s3_key}.
     */
    String store(UUID tenantId, String ownerType, UUID ownerId, String filename, byte[] content);

    /** Gera uma URL de acesso de curta duracao para a chave informada. */
    String generateSignedUrl(String storageKey);
}
