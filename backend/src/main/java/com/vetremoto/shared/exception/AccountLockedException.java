package com.vetremoto.shared.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Conta temporariamente bloqueada por excesso de tentativas de login invalidas
 * (HTTP 423 Locked) — distinto do 401 generico pra permitir o frontend mostrar
 * uma mensagem especifica ("tente novamente em alguns minutos").
 */
@ResponseStatus(HttpStatus.LOCKED)
public class AccountLockedException extends RuntimeException {
    public AccountLockedException(String message) {
        super(message);
    }
}
