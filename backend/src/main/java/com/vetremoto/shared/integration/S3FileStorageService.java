package com.vetremoto.shared.integration;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.time.Duration;
import java.util.UUID;

/**
 * Implementacao S3 de {@link FileStorageService} — perfil {@code prod}
 * (ver {@link LocalFileStorageService} para dev/MVP, que grava em disco).
 *
 * <p>{@link #store} faz {@code PutObject} num bucket privado (sem ACL publica —
 * ver {@code infra/s3-uploads.tf}); {@link #generateSignedUrl} devolve uma URL
 * pre-assinada de {@code GetObject} valida por {@link #SIGNED_URL_TTL}, que o
 * navegador carrega direto do S3 sem passar pelo backend. A chave do objeto
 * nunca inclui o nome original do arquivo (mesma regra do stub local): so
 * {@code <tenant>/<ownerType>/<ownerId>/<uuid><ext>}.</p>
 */
@Slf4j
@Service
@Profile("prod")
public class S3FileStorageService implements FileStorageService {

    private static final Duration SIGNED_URL_TTL = Duration.ofMinutes(15);

    private final S3Client s3;
    private final S3Presigner presigner;
    private final String bucket;

    public S3FileStorageService(
            S3Client s3,
            S3Presigner presigner,
            @Value("${vetremoto.storage.s3.bucket}") String bucket) {
        this.s3 = s3;
        this.presigner = presigner;
        this.bucket = bucket;
    }

    @Override
    public String store(UUID tenantId, String ownerType, UUID ownerId, String filename, byte[] content) {
        String extension = extractExtension(filename);
        String key = "%s/%s/%s/%s%s".formatted(tenantId, ownerType, ownerId, UUID.randomUUID(), extension);

        s3.putObject(
                PutObjectRequest.builder()
                        .bucket(bucket)
                        .key(key)
                        .contentType(contentTypeFor(extension))
                        .build(),
                RequestBody.fromBytes(content));

        log.debug("[s3] objeto gravado bucket={} key={}", bucket, key);
        return key;
    }

    @Override
    public String generateSignedUrl(String storageKey) {
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(SIGNED_URL_TTL)
                .getObjectRequest(b -> b.bucket(bucket).key(storageKey))
                .build();
        return presigner.presignGetObject(presignRequest).url().toString();
    }

    /**
     * Extrai apenas a extensao (ex.: {@code .jpg}) do nome original, sem jamais
     * propagar qualquer outra parte do nome do cliente. Limitada a poucos
     * caracteres alfanumericos — nunca contem {@code /}, {@code \} ou {@code ..}.
     * Identica a {@code LocalFileStorageService} (mesma regra do roadmap 5.3).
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

    /** Content-Type pra o S3 servir o arquivo inline (abrir no navegador, nao baixar). */
    private String contentTypeFor(String extension) {
        return switch (extension) {
            case ".jpg", ".jpeg" -> "image/jpeg";
            case ".png" -> "image/png";
            case ".pdf" -> "application/pdf";
            default -> "application/octet-stream";
        };
    }
}
