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
        // Chave nunca inclui o nome original do arquivo (regra do roadmap 5.3) —
        // evita vazar nomes de arquivo do usuario na chave e elimina qualquer risco
        // de path traversal (".."), ja que o nome do cliente nunca vira parte do path.
        String extension = extractExtension(filename);
        String key = "%s/%s/%s/%s%s".formatted(tenantId, ownerType, ownerId, UUID.randomUUID(), extension);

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

    /**
     * Extrai apenas a extensao (ex.: {@code .jpg}) do nome original, sem jamais
     * propagar qualquer outra parte do nome do cliente. Limitada a poucos
     * caracteres alfanumericos — nunca contem {@code /}, {@code \} ou {@code ..}.
     */
    private String extractExtension(String filename) {
        if (filename == null) {
            return "";
        }
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            return "";
        }
        String ext = filename.substring(dot + 1).replaceAll("[^a-zA-Z0-9]", "");
        return ext.isEmpty() ? "" : "." + ext.substring(0, Math.min(ext.length(), 10)).toLowerCase();
    }

    @Override
    public String generateSignedUrl(String storageKey) {
        // Stub: em producao seria uma URL S3 pre-assinada (15-60 min). Aqui e apenas
        // um marcador informativo — nao ha endpoint real servindo este caminho.
        long expiresAt = Instant.now().plusSeconds(900).getEpochSecond();
        return "local-dev://%s?expires=%d".formatted(storageKey, expiresAt);
    }
}
