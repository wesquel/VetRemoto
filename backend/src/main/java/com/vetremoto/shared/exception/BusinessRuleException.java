package com.vetremoto.shared.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Violacao de regra de negocio (HTTP 422 Unprocessable Entity).
 * Distinto do 400 (payload invalido): o payload e valido sintaticamente,
 * mas a operacao viola uma regra do dominio
 * (ex: tentar fechar snapshot sem relatorio de consumo gerado).
 */
@ResponseStatus(HttpStatus.UNPROCESSABLE_ENTITY)
public class BusinessRuleException extends RuntimeException {
    public BusinessRuleException(String message) {
        super(message);
    }
}
