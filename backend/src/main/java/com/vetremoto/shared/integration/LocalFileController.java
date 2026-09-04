package com.vetremoto.shared.integration;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;

/**
 * Serve de verdade os arquivos que {@link LocalFileStorageService} grava em
 * disco — sem isso, {@link LocalFileStorageService#generateSignedUrl} podia
 * devolver uma URL bonita, mas nada respondia nela. Autorização é só a
 * assinatura HMAC + expiração da própria URL ({@link LocalFileSigningService})
 * — sem JWT, de propósito: {@code <img src>}/`<a href>` não conseguem mandar
 * header {@code Authorization}, exatamente a mesma razão pela qual uma URL
 * pré-assinada do S3 real também não exige sessão.
 *
 * <p>Permitido sem autenticação em {@code SecurityConfig} — a segurança vem
 * da assinatura, não de RBAC.</p>
 */
@RestController
@RequestMapping("/api/v1/files")
@Profile("!prod")
@RequiredArgsConstructor
@Tag(name = "LocalFiles", description = "Serve arquivos do stub local de storage (dev/MVP) — substituído por S3 real na Fase 6")
public class LocalFileController {

    private static final String PREFIX = "/api/v1/files/";

    private final LocalFileSigningService signingService;

    @GetMapping("/**")
    @Operation(summary = "Baixar um arquivo armazenado localmente, via URL assinada (expira em 15 min)")
    public ResponseEntity<ByteArrayResource> get(
            HttpServletRequest request,
            @RequestParam long expires,
            @RequestParam String sig) {
        String key = extractKey(request);

        if (!signingService.isValid(key, expires, sig)) {
            return ResponseEntity.status(403).build();
        }

        // Normaliza e confirma que o caminho resolvido continua dentro de
        // BASE_DIR — defesa em profundidade contra path traversal, mesmo a
        // chave já sendo gerada só com UUID/tipo/extensão (nunca nome de
        // arquivo do cliente) em LocalFileStorageService.store().
        Path target = LocalFileStorageService.BASE_DIR.resolve(key).normalize();
        if (!target.startsWith(LocalFileStorageService.BASE_DIR) || !Files.isRegularFile(target)) {
            return ResponseEntity.notFound().build();
        }

        byte[] content;
        try {
            content = Files.readAllBytes(target);
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao ler arquivo local: " + key, e);
        }

        return ResponseEntity.ok()
                .contentType(contentTypeFor(key))
                .body(new ByteArrayResource(content));
    }

    private String extractKey(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String encoded = uri.substring(uri.indexOf(PREFIX) + PREFIX.length());
        return URLDecoder.decode(encoded, StandardCharsets.UTF_8);
    }

    private static MediaType contentTypeFor(String key) {
        String lower = key.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            return MediaType.IMAGE_JPEG;
        }
        if (lower.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }
        if (lower.endsWith(".pdf")) {
            return MediaType.APPLICATION_PDF;
        }
        return MediaType.APPLICATION_OCTET_STREAM;
    }
}
