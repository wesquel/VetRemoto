package com.vetremoto.shared.integration;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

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
 *
 * <p>{@link #generateSignedUrl} devolve uma URL de verdade, servida por
 * {@link LocalFileController} — antes disso devolvia um esquema fake
 * ({@code local-dev://...}) que nenhum navegador conseguia carregar (ver
 * débito técnico "photo_url em dev nunca é uma URL renderizável").</p>
 */
@Slf4j
@Service
@Profile("!prod")
@RequiredArgsConstructor
public class LocalFileStorageService implements FileStorageService {

    /** Package-visible — {@link LocalFileController} le do mesmo diretório pra servir. */
    static final Path BASE_DIR = Path.of("data", "uploads");

    private static final long SIGNED_URL_TTL_SECONDS = 900;

    private final LocalFileSigningService signingService;

    @Value("${vetremoto.storage.local.base-url}")
    private String fallbackBaseUrl;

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
        long expiresAt = Instant.now().plusSeconds(SIGNED_URL_TTL_SECONDS).getEpochSecond();
        String signature = signingService.sign(storageKey, expiresAt);
        // Chave nunca passa por encoding de path variable (que trocaria "/" por
        // "%2F" e Tomcat rejeita barra codificada por padrao) — concatenada direto
        // porque so contem UUID/tipo/extensao, nunca nome de arquivo do cliente.
        return currentBaseUrl() + "/api/v1/files/" + storageKey + "?expires=" + expiresAt + "&sig=" + signature;
    }

    /**
     * Detecta a origem (scheme+host+porta) da requisicao HTTP atual, pra a URL
     * funcionar tanto acessando o backend direto (dev local) quanto atras do
     * proxy do nginx no docker-compose (que repassa o header Host original —
     * ver {@code vetremoto-web/nginx.conf} — entao {@code getServerName()}/
     * {@code getServerPort()} ja refletem a origem que o navegador realmente
     * usou). Sem requisicao ativa (ex.: {@code AuditExportWorker}, que roda
     * numa thread {@code @Async}), cai pro valor configuravel.
     */
    private String currentBaseUrl() {
        try {
            return ServletUriComponentsBuilder.fromCurrentContextPath().build().toUriString();
        } catch (IllegalStateException noActiveRequest) {
            return fallbackBaseUrl;
        }
    }
}
