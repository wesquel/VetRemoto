package com.vetremoto.shared.integration;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.UUID;

/**
 * Implementacao local (dev/MVP) de {@link FileStorageService} — grava em
 * {@code ./data/uploads/<tenant>/<ownerType>/<ownerId>/}. Substituida por uma
 * implementacao S3 real na Fase 6 (upload -> validacao -> antivirus -> S3, ver
 * roadmap 5.3), sem qualquer mudanca nos Services que dependem desta interface.
 */
@Slf4j
@Service
public class LocalFileStorageService implements FileStorageService {

    private static final Path BASE_DIR = Path.of("data", "uploads");

    @Override
    public String store(UUID tenantId, String ownerType, UUID ownerId, String filename, byte[] content) {
        String key = "%s/%s/%s/%s-%s".formatted(
                tenantId, ownerType, ownerId, UUID.randomUUID(), filename);

        Path target = BASE_DIR.resolve(key);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, content);
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao gravar arquivo local: " + key, e);
        }

        log.debug("Arquivo armazenado localmente (stub S3): key={}", key);
        return key;
    }

    @Override
    public String generateSignedUrl(String storageKey) {
        // Stub: em producao seria uma URL S3 pre-assinada (15-60 min). Aqui e apenas
        // um marcador informativo — nao ha endpoint real servindo este caminho.
        long expiresAt = Instant.now().plusSeconds(900).getEpochSecond();
        return "local-dev://%s?expires=%d".formatted(storageKey, expiresAt);
    }
}
