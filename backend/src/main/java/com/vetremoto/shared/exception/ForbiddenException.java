package com.vetremoto.shared.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Acesso negado ao recurso (HTTP 403).
 * Lancada quando o ator autenticado nao tem permissao para a operacao
 * (ex: veterinario tentando acessar pet de outro tenant).
 */
@ResponseStatus(HttpStatus.FORBIDDEN)
public class ForbiddenException extends RuntimeException {
    public ForbiddenException() {
        super("Acesso negado.");
    }
    public ForbiddenException(String message) {
        super(message);
    }
}
