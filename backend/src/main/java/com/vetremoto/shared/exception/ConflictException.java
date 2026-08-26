package com.vetremoto.shared.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Conflito de estado (HTTP 409).
 * Exemplos: duplicata de pet detectada, prontuario ja existente para a consulta,
 * pet com atendimento em andamento sendo desativado.
 */
@ResponseStatus(HttpStatus.CONFLICT)
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
