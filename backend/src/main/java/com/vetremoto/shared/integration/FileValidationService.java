package com.vetremoto.shared.integration;

import com.vetremoto.shared.exception.BusinessRuleException;
import org.springframework.stereotype.Service;

/**
 * Validacao real de upload: tipo MIME por magic bytes (nao pela extensao do
 * nome do arquivo, facilmente falsificavel) e tamanho maximo. Sem antivirus —
 * decisao explicita (nao ha ClamAV/Lambda disponivel neste ambiente); fica
 * para a Fase 6, quando a integracao real com AWS existir.
 */
@Service
public class FileValidationService {

    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024; // 5 MB
    private static final long MAX_DOCUMENT_BYTES = 5L * 1024 * 1024; // 5 MB

    /** Retorna o MIME type real detectado, ou lanca {@link BusinessRuleException} se invalido. */
    public String validateImage(byte[] content) {
        if (content == null || content.length == 0) {
            throw new BusinessRuleException("Arquivo vazio.");
        }
        if (content.length > MAX_IMAGE_BYTES) {
            throw new BusinessRuleException("Arquivo excede o tamanho maximo permitido (5 MB).");
        }

        String mimeType = sniffImageMimeType(content);
        if (mimeType == null) {
            throw new BusinessRuleException(
                    "Tipo de arquivo nao suportado. Apenas JPEG e PNG sao aceitos para fotos.");
        }
        return mimeType;
    }

    /**
     * Igual a {@link #validateImage}, mas tambem aceita PDF — usado pelos anexos de
     * atendimento (documentos/imagens enviados pelo tutor antes da consulta).
     */
    public String validateDocument(byte[] content) {
        if (content == null || content.length == 0) {
            throw new BusinessRuleException("Arquivo vazio.");
        }
        if (content.length > MAX_DOCUMENT_BYTES) {
            throw new BusinessRuleException("Arquivo excede o tamanho maximo permitido (5 MB).");
        }

        String mimeType = sniffImageMimeType(content);
        if (mimeType == null && startsWith(content, 0x25, 0x50, 0x44, 0x46)) {
            mimeType = "application/pdf";
        }
        if (mimeType == null) {
            throw new BusinessRuleException(
                    "Tipo de arquivo nao suportado. Apenas JPEG, PNG e PDF sao aceitos como anexo.");
        }
        return mimeType;
    }

    /**
     * Detecta o tipo real pelos primeiros bytes (magic numbers) — ignora
     * completamente a extensao do nome enviado pelo cliente, que e trivial
     * de falsificar (ex.: renomear um {@code .exe} para {@code .jpg}).
     */
    private String sniffImageMimeType(byte[] content) {
        if (startsWith(content, 0xFF, 0xD8, 0xFF)) {
            return "image/jpeg";
        }
        if (startsWith(content, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) {
            return "image/png";
        }
        return null;
    }

    private boolean startsWith(byte[] content, int... expectedBytes) {
        if (content.length < expectedBytes.length) {
            return false;
        }
        for (int i = 0; i < expectedBytes.length; i++) {
            if ((content[i] & 0xFF) != expectedBytes[i]) {
                return false;
            }
        }
        return true;
    }
}
