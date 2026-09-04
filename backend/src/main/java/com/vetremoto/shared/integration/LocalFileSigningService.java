package com.vetremoto.shared.integration;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;

/**
 * Assina/valida as URLs que {@link LocalFileStorageService} devolve, pra
 * imitar o comportamento de uma URL pre-assinada do S3 real (tempo limitado,
 * sem exigir sessao/JWT — o proprio link e a autorizacao, exatamente como no
 * S3) sem depender de nenhum servico externo. Necessario porque {@code <img
 * src>} nao consegue mandar header {@code Authorization} — sem isso, o
 * endpoint que serve o arquivo teria que ser publico sem controle nenhum, ou
 * o app teria que buscar a imagem via fetch autenticado e converter pra blob
 * URL (bem mais complexo no frontend pra um stub de dev).
 *
 * <p>Chave gerada uma unica vez em memoria na subida do processo (mesmo
 * padrao do par RSA do {@code JwtConfig}) — cada reinicio do backend
 * invalida links assinados anteriormente, o que e aceitavel aqui: e um stub
 * de desenvolvimento, substituido por assinatura real do S3 na Fase 6 (que
 * tem a mesma limitacao de expirar, so que por design, nao por reinicio).</p>
 */
@Component
@Profile("!prod")
public class LocalFileSigningService {

    private static final String ALGORITHM = "HmacSHA256";

    private final SecretKeySpec key;

    public LocalFileSigningService() {
        byte[] secret = new byte[32];
        new SecureRandom().nextBytes(secret);
        this.key = new SecretKeySpec(secret, ALGORITHM);
    }

    public String sign(String storageKey, long expiresEpochSeconds) {
        return hmac(storageKey, expiresEpochSeconds);
    }

    public boolean isValid(String storageKey, long expiresEpochSeconds, String signature) {
        if (Instant.now().getEpochSecond() > expiresEpochSeconds) {
            return false;
        }
        String expected = hmac(storageKey, expiresEpochSeconds);
        // Comparacao em tempo constante — evita vazar quanto do hash bateu via timing.
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8), signature.getBytes(StandardCharsets.UTF_8));
    }

    private String hmac(String storageKey, long expiresEpochSeconds) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(key);
            byte[] raw = mac.doFinal((storageKey + '|' + expiresEpochSeconds).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(raw);
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao assinar URL de arquivo local", e);
        }
    }
}
